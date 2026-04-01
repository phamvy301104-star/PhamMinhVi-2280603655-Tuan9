var express = require("express");
var router = express.Router();
const { CheckLogin } = require("../utils/authHandler");
let messageModel = require("../schemas/messages");
let { uploadFile } = require("../utils/uploadHandler");

// GET / - lấy message cuối cùng của mỗi user mà user hiện tại nhắn tin
router.get("/", CheckLogin, async function (req, res, next) {
  try {
    let currentUserId = req.user._id;

    let lastMessages = await messageModel.aggregate([
      {
        $match: {
          $or: [{ from: currentUserId }, { to: currentUserId }],
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $addFields: {
          otherUser: {
            $cond: {
              if: { $eq: ["$from", currentUserId] },
              then: "$to",
              else: "$from",
            },
          },
        },
      },
      {
        $group: {
          _id: "$otherUser",
          lastMessage: { $first: "$$ROOT" },
        },
      },
      {
        $replaceRoot: { newRoot: "$lastMessage" },
      },
      { $sort: { createdAt: -1 } },
    ]);

    await messageModel.populate(lastMessages, [
      { path: "from", select: "username fullName avatarUrl" },
      { path: "to", select: "username fullName avatarUrl" },
    ]);

    res.send(lastMessages);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// GET /:userID - lấy toàn bộ message giữa user hiện tại và userID
router.get("/:userID", CheckLogin, async function (req, res, next) {
  try {
    let currentUserId = req.user._id;
    let otherUserId = req.params.userID;

    let messages = await messageModel
      .find({
        $or: [
          { from: currentUserId, to: otherUserId },
          { from: otherUserId, to: currentUserId },
        ],
      })
      .sort({ createdAt: 1 })
      .populate("from", "username fullName avatarUrl")
      .populate("to", "username fullName avatarUrl");

    res.send(messages);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// POST / - gửi message
router.post(
  "/",
  CheckLogin,
  uploadFile.single("file"),
  async function (req, res, next) {
    try {
      let currentUserId = req.user._id;
      let to = req.body.to;

      if (!to) {
        return res.status(400).send({ message: "to is required" });
      }

      let messageContent;
      if (req.file) {
        messageContent = {
          type: "file",
          text: "/uploads/" + req.file.filename,
        };
      } else {
        if (!req.body.text) {
          return res.status(400).send({ message: "text is required" });
        }
        messageContent = {
          type: "text",
          text: req.body.text,
        };
      }

      let newMessage = await messageModel.create({
        from: currentUserId,
        to: to,
        messageContent: messageContent,
      });

      let populated = await messageModel
        .findById(newMessage._id)
        .populate("from", "username fullName avatarUrl")
        .populate("to", "username fullName avatarUrl");

      res.send(populated);
    } catch (error) {
      res.status(500).send({ message: error.message });
    }
  }
);

module.exports = router;
