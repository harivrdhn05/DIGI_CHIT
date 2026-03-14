import os
from dotenv import load_dotenv
load_dotenv()

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_WHATSAPP_NUMBER = os.getenv("TWILIO_WHATSAPP_NUMBER", "whatsapp:+14155238886")

def send_whatsapp(to_phone: str, message: str) -> dict:
    if not TWILIO_ACCOUNT_SID:
        print(f"[DEMO WhatsApp] To {to_phone}: {message[:80]}...")
        return {"success": True, "demo": True}
    try:
        from twilio.rest import Client
        msg = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN).messages.create(
            body=message, from_=TWILIO_WHATSAPP_NUMBER, to=f"whatsapp:{to_phone}"
        )
        return {"success": True, "sid": msg.sid}
    except Exception as e:
        return {"success": False, "error": str(e)}

def send_otp_message(phone, otp):
    return send_whatsapp(phone, f"Your ChitFund Digital OTP is: *{otp}*\nValid for 10 minutes. Do not share.")

def send_welcome_message(phone, name):
    return send_whatsapp(phone, f"Welcome to ChitFund Digital, {name}! 🎉\nYour account is ready. Complete document verification to join groups.")

def send_auction_winner_notification(phone, name, group, amount):
    return send_whatsapp(phone, f"Congratulations {name}! 🏆\nYou won the auction for group {group}!\nAmount: ₹{amount:,.0f}\nPayout will be transferred to your UPI within 24 hours.")
