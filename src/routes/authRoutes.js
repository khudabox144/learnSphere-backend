const express = require("express");
const { register, login, getProfile } = require("../controllers/authController");
const verifyFirebaseToken = require("../middlewares/verifyFirebaseToken");

const router = express.Router();

router.post("/register", register); // role comes from frontend
router.post("/login", login);       // login doesn’t need role
router.get("/profile", verifyFirebaseToken, getProfile);

module.exports = router;
