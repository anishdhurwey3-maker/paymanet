// ---------------- PHONEPE PAYMENT -------------------
const axios = require("axios");
const crypto = require("crypto");

const PHONEPE_BASE_URL = "https://api-preprod.phonepe.com/apis/pg-sandbox"; // sandbox
const MERCHANT_ID = "YOUR_MERCHANT_ID";
const SALT_KEY = "YOUR_SALT_KEY";
const SALT_INDEX = "1"; // given by PhonePe

// Create Payment Order
app.post("/phonepe/create-order", async (req, res) => {
  try {
    const { amount } = req.body;
    const merchantTransactionId = "TXN_" + Date.now();
    const payload = {
      merchantId: MERCHANT_ID,
      merchantTransactionId,
      merchantUserId: "U_" + Date.now(),
      amount: amount * 100, // paise
      redirectUrl: `http://localhost:3000/phonepe/callback`,
      redirectMode: "POST",
      callbackUrl: `http://localhost:3000/phonepe/callback`,
      paymentInstrument: {
        type: "PAY_PAGE",
      },
    };

    const base64Payload = Buffer.from(JSON.stringify(payload)).toString("base64");
    const xVerify =
      crypto
        .createHash("sha256")
        .update(base64Payload + "/pg/v1/pay" + SALT_KEY)
        .digest("hex") +
      "###" +
      SALT_INDEX;

    const response = await axios.post(
      `${PHONEPE_BASE_URL}/pg/v1/pay`,
      { request: base64Payload },
      {
        headers: {
          "Content-Type": "application/json",
          "X-VERIFY": xVerify,
          "X-MERCHANT-ID": MERCHANT_ID,
        },
      }
    );

    const data = response.data;
    if (data.success && data.data.instrumentResponse.redirectInfo.url) {
      res.redirect(data.data.instrumentResponse.redirectInfo.url);
    } else {
      res.send("PhonePe payment initiation failed!");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("Error initiating PhonePe payment");
  }
});

// Payment callback
app.post("/phonepe/callback", (req, res) => {
  res.send(`
    <h2>Payment Callback Received</h2>
    <pre>${JSON.stringify(req.body, null, 2)}</pre>
  `);
});
