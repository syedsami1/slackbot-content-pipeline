// const sgMail = require('@sendgrid/mail');
// const config = require('../config/environment');
// const logger = require('../utils/logger');
// const fs = require('fs');

// class EmailService {
//   constructor() {
//     if (config.sendgrid.apiKey) {
//       sgMail.setApiKey(config.sendgrid.apiKey);
//       this.enabled = true;
//     } else {
//       this.enabled = false;
//       logger.warn('SendGrid not configured, email functionality disabled');
//     }
//   }

//   async sendReportEmail(toEmail, pdfUrl, pdfPath) {
//     if (!this.enabled) {
//       logger.warn('Email service not enabled');
//       return false;
//     }

//     try {
//       const attachment = pdfPath ? {
//         content: fs.readFileSync(pdfPath).toString('base64'),
//         filename: 'content-pipeline-report.pdf',
//         type: 'application/pdf',
//         disposition: 'attachment'
//       } : null;

//       const msg = {
//         to: toEmail,
//         from: config.sendgrid.fromEmail,
//         subject: 'Your Content Pipeline Report is Ready',
//         text: `Your content pipeline report has been generated successfully.\n\nYou can download it here: ${pdfUrl}\n\nThank you for using Slackbot Content Pipeline!`,
//         html: `
          
//             Content Pipeline Report Ready
//             Your content pipeline report has been generated successfully!
            
              
//                 Download Report
              
            
            
//               Thank you for using Slackbot Content Pipeline!
            
          
//         `
//       };

//       if (attachment) {
//         msg.attachments = [attachment];
//       }

//       await sgMail.send(msg);
//       logger.info(`Report email sent to ${toEmail}`);
//       return true;
//     } catch (error) {
//       logger.error('Failed to send email', error);
//       return false;
//     }
//   }
// }

// module.exports = new EmailService();