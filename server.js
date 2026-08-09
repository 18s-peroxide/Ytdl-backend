const express = require('express');
const play = require('play-dl');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

app.post('/convert', async (req, res) => {
    const { youtubeUrl } = req.body;

    if (!youtubeUrl || play.yt_validate(youtubeUrl) !== 'video') {
        return res.status(400).json({ error: "Invalid YouTube URL" });
    }

    try {
        // Fetch info using play-dl (handles YT anti-bot checks better)
        const videoInfo = await play.video_info(youtubeUrl);
        const stream = await play.stream_from_info(videoInfo, { quality: 2 }); // Highest audio quality

        return res.json({
            success: true,
            title: videoInfo.video_details.title,
            duration: videoInfo.video_details.durationInSec,
            audioUrl: stream.url
        });
    } catch (err) {
        console.error("Extraction error:", err);
        return res.status(500).json({ error: "YouTube blocked request or video unavailable: " + err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
