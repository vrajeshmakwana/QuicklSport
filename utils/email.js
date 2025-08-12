import nodemailer from 'nodemailer';

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Send OTP verification email
export const sendVerificationOTP = async (email, name, otp) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: `"QuickCourt" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Verify Your QuickCourt Account',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your Account</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #06b6d4, #10b981); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .otp-box { background-color: #f8fafc; border: 2px dashed #06b6d4; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
          .otp-code { font-size: 32px; font-weight: bold; color: #06b6d4; letter-spacing: 5px; }
          .footer { background-color: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; }
          .btn { display: inline-block; background: linear-gradient(135deg, #06b6d4, #10b981); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to QuickCourt!</h1>
            <p>Your sports booking platform</p>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>Thank you for signing up with QuickCourt! To complete your account verification, please use the OTP code below:</p>
            
            <div class="otp-box">
              <p style="margin: 0; color: #374151;">Your verification code is:</p>
              <div class="otp-code">${otp}</div>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">This code will expire in 10 minutes</p>
            </div>
            
            <p>If you didn't create an account with QuickCourt, please ignore this email.</p>
            
            <p>Best regards,<br>The QuickCourt Team</p>
          </div>
          <div class="footer">
            <p>This is an automated email. Please do not reply to this message.</p>
            <p>&copy; 2024 QuickCourt. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Verification OTP sent to ${email}`);
    return true;
  } catch (error) {
    console.error('❌ Error sending verification email:', error);
    throw new Error('Failed to send verification email');
  }
};

// Send password reset OTP email
export const sendPasswordResetOTP = async (email, name, otp) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: `"QuickCourt" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Reset Your QuickCourt Password',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Password</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #dc2626, #ea580c); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .otp-box { background-color: #fef2f2; border: 2px dashed #dc2626; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
          .otp-code { font-size: 32px; font-weight: bold; color: #dc2626; letter-spacing: 5px; }
          .footer { background-color: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; }
          .warning { background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
            <p>QuickCourt Account Security</p>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>We received a request to reset your QuickCourt account password. Use the OTP code below to reset your password:</p>
            
            <div class="otp-box">
              <p style="margin: 0; color: #374151;">Your password reset code is:</p>
              <div class="otp-code">${otp}</div>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">This code will expire in 10 minutes</p>
            </div>
            
            <div class="warning">
              <strong>Security Notice:</strong> If you didn't request this password reset, please ignore this email and ensure your account is secure.
            </div>
            
            <p>Best regards,<br>The QuickCourt Team</p>
          </div>
          <div class="footer">
            <p>This is an automated email. Please do not reply to this message.</p>
            <p>&copy; 2024 QuickCourt. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Password reset OTP sent to ${email}`);
    return true;
  } catch (error) {
    console.error('❌ Error sending password reset email:', error);
    throw new Error('Failed to send password reset email');
  }
};

// Send booking confirmation email
export const sendBookingConfirmation = async (email, name, bookingDetails) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: `"QuickCourt" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Booking Confirmation - QuickCourt',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Booking Confirmation</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .booking-details { background-color: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 20px; margin: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; margin: 10px 0; }
          .footer { background-color: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 14px; }
          .success-badge { background-color: #10b981; color: white; padding: 5px 15px; border-radius: 20px; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="success-badge">✓ Confirmed</div>
            <h1>Booking Confirmed!</h1>
            <p>Your court is reserved</p>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>Great news! Your booking has been confirmed. Here are your booking details:</p>
            
            <div class="booking-details">
              <h3>Booking Details</h3>
              <div class="detail-row">
                <strong>Booking ID:</strong>
                <span>${bookingDetails.id}</span>
              </div>
              <div class="detail-row">
                <strong>Facility:</strong>
                <span>${bookingDetails.facilityName}</span>
              </div>
              <div class="detail-row">
                <strong>Court:</strong>
                <span>${bookingDetails.courtName}</span>
              </div>
              <div class="detail-row">
                <strong>Date:</strong>
                <span>${bookingDetails.date}</span>
              </div>
              <div class="detail-row">
                <strong>Time:</strong>
                <span>${bookingDetails.timeSlot}</span>
              </div>
              <div class="detail-row">
                <strong>Total Amount:</strong>
                <span style="color: #10b981; font-weight: bold;">$${bookingDetails.totalPrice}</span>
              </div>
            </div>
            
            <p>Please arrive 15 minutes before your scheduled time. Don't forget to bring a valid ID.</p>
            
            <p>Best regards,<br>The QuickCourt Team</p>
          </div>
          <div class="footer">
            <p>Need help? Contact us at support@quickcourt.com</p>
            <p>&copy; 2024 QuickCourt. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Booking confirmation sent to ${email}`);
    return true;
  } catch (error) {
    console.error('❌ Error sending booking confirmation:', error);
    throw new Error('Failed to send booking confirmation');
  }
};

export default {
  sendVerificationOTP,
  sendPasswordResetOTP,
  sendBookingConfirmation
};
