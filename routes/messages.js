var express = require('express');
var router = express.Router();
let messageSchema = require('../schemas/messages')
let userSchema = require('../schemas/users')
let { CheckLogin } = require('../utils/authHandler')
let { uploadFile } = require('../utils/uploadHandler')

// GET / - lấy message cuối cùng của mỗi user mà user hiện tại nhắn tin
router.get('/', CheckLogin, async function (req, res, next) {
    let user01 = req.user._id;
    let messages = await messageSchema.find({
        $or: [{
            from: user01
        }, {
            to: user01
        }]
    }).sort({
        createdAt: -1
    })
    let messageMap = new Map();
    for (const message of messages) {
        let user02 = user01.toString() == message.from.toString() ? message.to.toString() :
            message.from.toString();
        if (!messageMap.has(user02)) {
            messageMap.set(user02, message)
        }
    }
    let result = [];
    messageMap.forEach(function (value, key) {
        result.push({
            user: key,
            message: value
        })
    })
    res.send(result)
});

// GET /:userid - lấy toàn bộ message giữa user hiện tại và userid
router.get('/:userid', CheckLogin, async function (req, res, next) {
    let user01 = req.user._id;
    let userTo = req.params.userid;
    let getUser = await userSchema.findById(userTo);
    if (!getUser) {
        res.status(404).send({
            message: "user khong ton tai"
        })
        return;
    }
    let messages = await messageSchema.find({
        $or: [{
            from: user01,
            to: userTo
        }, {
            to: user01,
            from: userTo
        }]
    }).sort({
        createdAt: -1
    })
    res.send(messages)
});

// POST / - gửi message
router.post('/', CheckLogin, uploadFile.single('file'), async function (req, res, next) {
    let user01 = req.user._id;
    let userTo = req.body.to;
    let getUser = await userSchema.findById(userTo);
    if (!getUser) {
        res.status(404).send({
            message: "user khong ton tai"
        })
        return;
    }
    let message = {};
    if (req.file) {
        message.type = 'file';
        message.text = req.file.path
    } else {
        message.type = 'text';
        message.text = req.body.text
    }
    let newMess = new messageSchema({
        from: user01,
        to: userTo,
        messageContent: message
    })
    await newMess.save();
    res.send(newMess)
});

module.exports = router;
