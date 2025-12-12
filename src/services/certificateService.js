const Certificate = require('../models/Certificate');
const PDFDocument = require('pdfkit');

const generateCertificate = async (userId, courseId) => {
  try {
    // Generate unique certificate ID
    const certificateId = 'CERT_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    const certificate = new Certificate({
      student: userId,
      course: courseId,
      certificateId,
      issueDate: new Date(),
      expiresAt: null // Set expiry if needed
    });
    
    await certificate.save();
    
    // Generate PDF
    const pdfBuffer = await createCertificatePDF(certificateId, userId, courseId);
    
    return {
      certificate,
      pdfBuffer
    };
  } catch (error) {
    throw error;
  }
};

const createCertificatePDF = async (certificateId, userId, courseId) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'A4'
    });
    
    const buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      resolve(Buffer.concat(buffers));
    });
    
    // Add certificate design
    doc.rect(0, 0, doc.page.width, doc.page.height).fill('#f8f9fa');
    
    // Title
    doc.fontSize(40).fillColor('#2c3e50').text('Certificate of Completion', 100, 100, {
      align: 'center'
    });
    
    // Certificate ID
    doc.fontSize(12).fillColor('#7f8c8d').text(`Certificate ID: ${certificateId}`, 100, 400);
    
    // Footer
    doc.fontSize(10).fillColor('#95a5a6').text('Issued by LearnPlatform', 100, 550, {
      align: 'center'
    });
    
    doc.end();
  });
};

module.exports = { generateCertificate };