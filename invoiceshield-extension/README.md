# InvoiceShield — Gmail Fraud Inspector (Manifest V3 Prototype)

Privacy-first Chrome / Edge developer-mode prototype that inspects opened Gmail messages locally before optionally calling your InvoiceShield backend (`/api/analyze`).

## Setup (Unpacked Developer Mode)
1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this `invoiceshield-extension/` folder.
4. Open an email in Gmail (`https://mail.google.com/`), click the **InvoiceShield** toolbar icon, and run **Run Local Check on Open Email**.

## Privacy & Limits
- No OAuth, Gmail API credentials, or email password required.
- Runs local rule checks first; calls `/api/analyze` only when you explicitly click the button.
- SPF, DKIM, and DMARC cryptographic headers cannot be verified from the Gmail DOM alone — download the `.eml` file and inspect it in the InvoiceShield dashboard `/scan`.
