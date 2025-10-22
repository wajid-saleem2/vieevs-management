#!/usr/bin/env python
"""
convert_emp_to_vee.py

Convert employee codes of the form EMP-YYYY-NNN to VEE-NN (zero-padded 2 digits).
Usage:
  python convert_emp_to_vee.py        # dry-run, prints proposed updates
  python convert_emp_to_vee.py --apply   # actually updates the DB

Always BACKUP DB before running with --apply.
"""

import os
import sys
import re
import argparse

# Bootstrap Django (adjust settings module if different)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
import django
django.setup()

from accounts.models import Employee

pattern = re.compile(r'^\s*EMP-\d{4}-(\d+)\s*$', re.IGNORECASE)

def load_existing_vees():
    return set(Employee.objects.filter(employee_code__startswith='VEE-').values_list('employee_code', flat=True))

def next_free_vee(existing_set, start=1):
    i = start
    while True:
        code = f'VEE-{i:02d}'
        if code not in existing_set:
            return code
        i += 1

def find_candidates(limit=None):
    qs = Employee.objects.exclude(employee_code__isnull=True).exclude(employee_code__startswith='VEE-').order_by('id')
    if limit:
        return list(qs[:limit])
    return list(qs)

def main(apply=False, limit=None):
    existing = load_existing_vees()
    candidates = find_candidates(limit=limit)
    changes = []

    for emp in candidates:
        old = (emp.employee_code or '').strip()
        m = pattern.match(old)
        if not m:
            changes.append((emp.id, old, None, 'SKIP - no EMP pattern'))
            continue
        num = int(m.group(1))
        new_code = f'VEE-{num:02d}'
        if new_code in existing:
            new_code = next_free_vee(existing, start=1)
            note = 'COLLISION -> next free used'
        else:
            note = 'OK'
        changes.append((emp.id, old, new_code, note))
        if apply and new_code:
            emp.employee_code = new_code
            emp.save(update_fields=['employee_code'])
            existing.add(new_code)

    # Print summary
    to_apply = [c for c in changes if c[2]]
    skipped = [c for c in changes if c[2] is None]
    print("\nProposed updates:")
    for empid, old, new, note in changes:
        if new:
            print(f"  id={empid}: {old} -> {new}  ({note})")
        else:
            print(f"  id={empid}: {old}  ({note})")

    print(f"\nTotal candidates: {len(candidates)}. To update: {len(to_apply)}. Skipped: {len(skipped)}.")

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply', action='store_true', help='Apply changes to the DB')
    parser.add_argument('--limit', type=int, default=None, help='Limit number of rows (for testing)')
    args = parser.parse_args()
    main(apply=args.apply, limit=args.limit)


    #python .\convert_emp_to_vee.py 
    #python .\convert_emp_to_vee.py --apply