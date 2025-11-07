import express from 'express';
import bodyParser from 'body-parser';
import { v4 as uuidv4 } from 'uuid';
import twilio from 'twilio';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
app.use(bodyParser.json());
app.use(express.static('../public'));

const otpStore = {};
const twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
const TWILIO_NUMBER = process.env.TWILIO_NUMBER;

app.post('/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.json({ success:false, message:'Phone missing' });
  const otp = Math.floor(100000 + Math.random()*900000).toString();
  const sessionId = uuidv4();
  otpStore[sessionId] = { phone, otp, expires: Date.now()+5*60*1000 };
  try {
    await twilioClient.messages.create({
      from: TWILIO_NUMBER,
      to: phone,
      body: `Your verification OTP is: ${otp}`
    });
    res.json({ success:true, sessionId });
  } catch(e){
    console.error(e);
    res.json({ success:false, message:'Failed to send OTP' });
  }
});

app.post('/verify-otp', (req,res)=>{
  const { sessionId, otp } = req.body;
  if (!sessionId || !otp || !otpStore[sessionId]) return res.json({ success:false });
  const entry = otpStore[sessionId];
  if (Date.now() > entry.expires) { delete otpStore[sessionId]; return res.json({ success:false, message:'OTP expired' }); }
  if (otp === entry.otp) { delete otpStore[sessionId]; return res.json({ success:true }); }
  res.json({ success:false, message:'Incorrect OTP' });
});

app.listen(process.env.PORT || 3000, ()=>console.log('Server running'));
