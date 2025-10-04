const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json());

// Jambonz API details from environment variables
const JAM_API = process.env.JAMBONZ_API || "http://api-server.jambonz:3000/v1/Accounts";
const ACCOUNT_SID = process.env.ACCOUNT_SID;
const AUTH_TOKEN = process.env.AUTH_TOKEN;
const APP_SID = process.env.APP_SID;

// Outbound call route
app.post("/call", async (req, res) => {
  try {
    const { from, to } = req.body;

    // Validate input
    if (!from || !to) {
      return res.status(400).json({ error: "Missing 'from' or 'to' in request body" });
    }

    // Prepare the 'to' field based on whether it's a SIP URI or phone number
    const toField = to.startsWith("sip:") ? { type: "sip", sipUri: to } : { type: "phone", number: to };

    const response = await axios.post(
      `${JAM_API}/${ACCOUNT_SID}/Calls`,
      {
        from,  // e.g., "sip:zoiper@jambonz.local" or phone number
        to: toField,  // { type: "sip", sipUri: "sip:zoiper@jambonz.local" } or { type: "phone", number: "15551234567" }
        application_sid: APP_SID,  // Webhook app SID configured in Jambonz portal
        timeout: 30,  // Seconds to wait for answer
        tag: { source: "node-app" }  // Optional metadata
      },
      {
        headers: {
          Authorization: `Bearer ${AUTH_TOKEN}`,  // Use Bearer token for Jambonz API
          "Content-Type": "application/json"
        }
      }
    );

    console.log(`Call initiated successfully: ${response.data.sid}`);
    res.json({ status: "call initiated", data: response.data });
  } catch (err) {
    console.error("Error initiating call:", err.response ? err.response.data : err.message);
    res.status(err.response?.status || 500).json({
      error: "Call failed",
      details: err.response ? err.response.data : err.message
    });
  }
});

// Webhook endpoint for call flow (inbound or outbound call control)
app.post("/webhook", (req, res) => {
  console.log("Inbound request from Jambonz:", JSON.stringify(req.body, null, 2));

  // Respond with a simple call flow: play message, pause, then hang up
  res.json([
    {
      verb: "say",
      text: "Hello, welcome to Jambonz!"
    },
    {
      verb: "pause",
      length: 1
    },
    {
      verb: "hangup"
    }
  ]);
});

// Health check endpoint for debugging
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

app.listen(3000, () => console.log("Node.js outbound app running on port 3000"));
