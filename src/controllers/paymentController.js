const Payment = require('../models/Payment');
const User = require('../models/User');
const Course = require('../models/Course');

// Simulated bank API (replace with real bank API later)
const fakeBankAPI = {
  processPayment: async (paymentDetails) => {
    // Simulate bank processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: 'TXN_' + Math.random().toString(36).substr(2, 9),
          status: 'completed',
          timestamp: new Date()
        });
      }, 1000);
    });
  }
};

const processPayment = async (req, res) => {
  try {
    const { courseId, paymentMethod, paymentDetails } = req.body;
    
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    // Process with fake bank
    const bankResponse = await fakeBankAPI.processPayment(paymentDetails);
    
    if (!bankResponse.success) {
      return res.status(400).json({ error: 'Payment failed' });
    }
    
    // Create payment record
    const payment = new Payment({
      student: req.user._id,
      course: courseId,
      amount: course.price,
      teacher: course.teacher,
      organizer: course.organizer,
      transactionId: bankResponse.transactionId,
      status: bankResponse.status,
      paymentMethod
    });
    
    await payment.save();
    
    // Distribute funds (80% teacher, 20% organizer)
    const teacherShare = course.price * 0.8;
    const organizerShare = course.price * 0.2;
    
    // Update wallet balances
    await User.findByIdAndUpdate(course.teacher, {
      $inc: { walletBalance: teacherShare }
    });
    
    if (course.organizer) {
      await User.findByIdAndUpdate(course.organizer, {
        $inc: { walletBalance: organizerShare }
      });
    }
    
    // Enroll student in course (call enrollCourse function)
    // You can call the enrollCourse function here or redirect
    
    res.json({
      success: true,
      payment,
      message: 'Payment successful! You are now enrolled in the course.'
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Payment processing failed' });
  }
};

const getWalletBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ balance: user.walletBalance });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch balance' });
  }
};

module.exports = { processPayment, getWalletBalance };