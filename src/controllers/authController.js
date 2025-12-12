const User = require("../models/User");

// Register
exports.register = async (req, res) => {
  try {
    const { firebaseUid, name, email, role } = req.body;

    let user = await User.findOne({ firebaseUid });
    if (user) return res.status(400).json({ message: "User already exists" });

    user = new User({ firebaseUid, name, email, role });
    await user.save();

    res.status(201).json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { firebaseUid } = req.body;
    const user = await User.findOne({ firebaseUid });

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Profile
exports.getProfile = async (req, res) => {
  try {
    const { uid } = req.user; // from Firebase middleware
    const user = await User.findOne({ firebaseUid: uid });

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};
