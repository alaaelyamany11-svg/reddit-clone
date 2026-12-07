const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, "../uploads"));
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + "-" +
            Math.round(Math.random() * 1e9);
        cb(null, uniqueName + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const allowed = /^(image\/(jpeg|png|gif|webp)|video\/mp4|video\/webm|video\/quicktime)$/;

    if (allowed.test(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only supported images and videos are allowed"));
    }
};

module.exports = multer({
    storage,
    fileFilter,
    limits: { fileSize: 50 * 1024 * 1024 }
});