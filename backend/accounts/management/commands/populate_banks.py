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
            {'name': 'SUMMIT BANK', 'bank_code': '81'},
            {'name': 'HABIB BANK LIMITED', 'bank_code': '54'},
            {'name': 'BANK AL HABIB LIMITED', 'bank_code': '23'},
            {'name': 'ALLIED BANK LIMITED', 'bank_code': '14'},
            {'name': 'KASB BANK', 'bank_code': '65'},
            {'name': 'FAYSAL BANK', 'bank_code': '60'},
            {'name': 'ASKARI BANK', 'bank_code': '17'},
            {'name': 'JS BANK', 'bank_code': '18'},
            {'name': 'BANK OF PUNJAB', 'bank_code': '83'},
            {'name': 'BANK ALFALAH', 'bank_code': '53'},
            {'name': 'BANK ISLAMI', 'bank_code': '21'},
            {'name': 'TAMEER/TELENOR MICROFINANCE BANK', 'bank_code': '41'},
            {'name': 'SONERI BANK', 'bank_code': '85'},
            {'name': 'NIB BANK', 'bank_code': '59'},
            {'name': 'STANDARD CHARTERED BANK', 'bank_code': '38'},
            {'name': 'NATIONAL BANK OF PAKISTAN', 'bank_code': '70'},
            {'name': 'MCB ISLAMIC BANK', 'bank_code': '93'},
            {'name': 'NRSP MICROFINANCE BANK LTD', 'bank_code': '7777'},
            {'name': 'ADVANS PAKISTAN MICRO FINANCE BANK LTD', 'bank_code': '5555'},
            {'name': 'BANK OF KHYBER', 'bank_code': '61'},
            {'name': 'UNITED BANK LIMITED OMNI', 'bank_code': '4444'},
            {'name': 'NRSP', 'bank_code': '6666_'},
            {'name': 'FINJA MICROFINANCE BANK', 'bank_code': '24'},
            {'name': 'THE FIRST MICROFINANCE BANK/HABIB MICROFINANCE BANK', 'bank_code': '94'},
            {'name': 'FINCA MICROFINANCE BANK', 'bank_code': '3333'},
            {'name': 'SADAPAY PRIVATE LIMITED', 'bank_code': '63'},
            {'name': 'KHUSHHALI MICROFINANCE BANK LIMITED', 'bank_code': '6666'},
            {'name': 'SME BANK', 'bank_code': '15'},
            {'name': 'ZARAI TARAQIATI BANK LIMITED', 'bank_code': '19'},
            {'name': 'AL BARKA MICROFINANCE BANK', 'bank_code': '20'},
            {'name': 'NAYAPAY', 'bank_code': '67'},
            {'name': 'UNITED BANK LIMITED', 'bank_code': '86'},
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
