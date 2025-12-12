const Course = require('../models/Course');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const { uploadToCloudinary } = require('../services/cloudinaryService');

const createCourse = async (req, res) => {
  try {
    const { title, description, category, price } = req.body;
    
    const course = new Course({
      title,
      description,
      category,
      price,
      teacher: req.user._id,
      organizer: req.body.organizerId || null
    });
    
    if (req.file) {
      const result = await uploadToCloudinary(req.file.path, 'course-thumbnails');
      course.thumbnail = result.secure_url;
    }
    
    await course.save();
    
    // Add to teacher's created courses
    await User.findByIdAndUpdate(req.user._id, {
      $push: { createdCourses: course._id }
    });
    
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create course' });
  }
};

const addLesson = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, type, content, duration } = req.body;
    
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    // Check if user is teacher of this course
    if (course.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    let mediaUrl = content;
    
    // Handle file uploads
    if (req.file) {
      let folder = 'course-lessons/';
      switch (type) {
        case 'video':
          folder += 'videos';
          break;
        case 'audio':
          folder += 'audio';
          break;
        case 'image':
          folder += 'images';
          break;
      }
      
      const result = await uploadToCloudinary(req.file.path, folder);
      mediaUrl = result.secure_url;
    }
    
    course.lessons.push({
      title,
      type,
      content: mediaUrl,
      duration
    });
    
    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add lesson' });
  }
};

const enrollCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId
    });
    
    if (existingEnrollment) {
      return res.status(400).json({ error: 'Already enrolled' });
    }
    
    // Create enrollment
    const enrollment = new Enrollment({
      student: req.user._id,
      course: courseId,
      progress: 0,
      completedLessons: []
    });
    
    await enrollment.save();
    
    // Update course student count
    course.studentsEnrolled.push(req.user._id);
    course.totalStudents += 1;
    await course.save();
    
    // Update user's enrolled courses
    await User.findByIdAndUpdate(req.user._id, {
      $push: { enrolledCourses: courseId }
    });
    
    res.json({ success: true, enrollment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to enroll' });
  }
};

module.exports = { createCourse, addLesson, enrollCourse };