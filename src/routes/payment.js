const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Course = require('../models/Course');
const User = require('../models/User');
const admin = require('firebase-admin');

// Mock payment processing
const mockPaymentProcessor = {
  process: async (paymentDetails) => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      success: true,
      transactionId: 'TXN_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      status: 'completed',
      amount: paymentDetails.amount,
      timestamp: new Date()
    };
  }
};

// Process payment for course
router.post('/process', async (req, res) => {
  try {
    const { courseId, paymentMethod = 'card' } = req.body;
    const token = req.headers.authorization?.split('Bearer ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Verify token and get user
    const decodedToken = await admin.auth().verifyIdToken(token);
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Mock payment processing
    const paymentResult = await mockPaymentProcessor.process({
      amount: course.price,
      currency: 'USD',
      paymentMethod
    });

    if (!paymentResult.success) {
      return res.status(400).json({ error: 'Payment failed' });
    }

    // Create payment record
    const payment = new Payment({
      student: user._id,
      course: course._id,
      amount: course.price,
      transactionId: paymentResult.transactionId,
      status: paymentResult.status,
      paymentMethod,
      teacher: course.teacher,
      organizer: course.organizer || course.teacher
    });

    await payment.save();

    // Distribute earnings (80% teacher, 20% organizer)
    const teacherShare = course.price * 0.8;
    const organizerShare = course.price * 0.2;

    // Update teacher's wallet
    await User.findByIdAndUpdate(course.teacher, {
      $inc: { walletBalance: teacherShare }
    });

    // Update organizer's wallet if different from teacher
    if (course.organizer && course.organizer.toString() !== course.teacher.toString()) {
      await User.findByIdAndUpdate(course.organizer, {
        $inc: { walletBalance: organizerShare }
      });
    }

    // Enroll student in course
    course.studentsEnrolled.push(user._id);
    await course.save();

    // Add course to user's enrolled courses
    user.enrolledCourses.push(course._id);
    await user.save();

    res.json({
      success: true,
      payment,
      message: 'Payment successful! You are now enrolled in the course.'
    });

  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ error: 'Payment processing failed' });
  }
});

// Get user's payment history
router.get('/history', async (req, res) => {
  try {
    const token = req.headers.authorization?.split('Bearer ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decodedToken = await admin.auth().verifyIdToken(token);
    const user = await User.findOne({ firebaseUID: decodedToken.uid });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const payments = await Payment.find({ student: user._id })
      .populate('course', 'title thumbnail price')
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Failed to fetch payment history' });
  }
});

module.exports = router;