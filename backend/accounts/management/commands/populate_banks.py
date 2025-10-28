from django.core.management.base import BaseCommand
from accounts.models import Bank


class Command(BaseCommand):
    help = 'Populate Pakistani banks with their codes'

    def handle(self, *args, **kwargs):
        banks_data = [
            {'name': 'MEEZAN BANK LIMITED', 'bank_code': '89'},
            {'name': 'SAMBA BANK LIMITED', 'bank_code': '28'},
            {'name': 'SINDH BANK', 'bank_code': '43'},
            {'name': 'HABIB METRO BANK', 'bank_code': '64'},
            {'name': 'WASEELA MOBICASH MOBILINK JAZZCASH', 'bank_code': '1111'},
            {'name': 'DUBAI ISLAMIC BANK', 'bank_code': '13'},
            {'name': 'CITI BANK', 'bank_code': '46'},
            {'name': 'U MICROFINANCE BANK LIMITED', 'bank_code': '45'},
            {'name': 'MCB BANK', 'bank_code': '62'},
            {'name': 'INDUSTRIAL AND COMMERCIAL BANK OF CHINA', 'bank_code': '88'},
            {'name': 'FIRST WOMEN BANK', 'bank_code': '47'},
            {'name': 'BURJ BANK LIMITED', 'bank_code': '3'},
            {'name': 'SILK BANK', 'bank_code': '66'},
            {'name': 'APNA MICROFINANCE BANK', 'bank_code': '2222'},
            {'name': 'AL BARKA', 'bank_code': '16'},
            {'name': 'HABIB BANK LIMITED (HBL)', 'bank_code': '01'},
            {'name': 'NATIONAL BANK OF PAKISTAN (NBP)', 'bank_code': '02'},
            {'name': 'UNITED BANK LIMITED (UBL)', 'bank_code': '03'},
            {'name': 'ALLIED BANK LIMITED', 'bank_code': '04'},
            {'name': 'BANK ALFALAH LIMITED', 'bank_code': '05'},
            {'name': 'ASKARI BANK LIMITED', 'bank_code': '06'},
            {'name': 'STANDARD CHARTERED BANK', 'bank_code': '07'},
            {'name': 'FAYSAL BANK LIMITED', 'bank_code': '08'},
            {'name': 'BANK AL HABIB LIMITED', 'bank_code': '09'},
            {'name': 'JS BANK LIMITED', 'bank_code': '10'},
        ]

        created_count = 0
        updated_count = 0

        for bank_data in banks_data:
            bank, created = Bank.objects.update_or_create(
                bank_code=bank_data['bank_code'],
                defaults={'name': bank_data['name'], 'is_active': True}
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f'Created: {bank.name}'))
            else:
                updated_count += 1
                self.stdout.write(self.style.WARNING(f'Updated: {bank.name}'))

        self.stdout.write(self.style.SUCCESS(
            f'\nCompleted! Created: {created_count}, Updated: {updated_count}'
        ))
