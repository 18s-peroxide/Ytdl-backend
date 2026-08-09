const express = require('express');
const ytdl = require('@distube/ytdl-core');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

app.post('/convert', async (req, res) => {
    const { youtubeUrl } = req.body;

    if (!youtubeUrl || !ytdl.validateURL(youtubeUrl)) {
        return res.status(400).json({ error: "Invalid YouTube URL" });
    }

    try {
        const info = await ytdl.getInfo(youtubeUrl);
        const format = ytdl.chooseFormat(info.formats, { quality: 'highestaudio' });

        return res.json({
            success: true,
            title: info.videoDetails.title,
            duration: info.videoDetails.lengthSeconds,
            audioUrl: format.url
        });
    } catch (err) {
        return res.status(500).json({ error: "Failed to process video: " + err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
