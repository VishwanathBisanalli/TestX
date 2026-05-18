import axios from 'axios';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';

const test = async () => {
  const url = 'http://localhost:5000/api/damage/analyze';
  const form = new FormData();
  
  // assuming we have some sample images in uploads or somewhere, but the user has uploaded some.
  const files = fs.readdirSync('uploads').filter(f => f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.jpeg'));
  if (files.length < 2) {
    console.error("Need at least 2 images in uploads to test");
    return;
  }

  form.append('before_image', fs.createReadStream(path.join('uploads', files[0])));
  form.append('after_image', fs.createReadStream(path.join('uploads', files[1])));
  form.append('booking_id', '60f8d9b1c9e7b21e8c8b4567'); // pseudo id

  try {
    console.log("Sending request to damage API...");
    const res = await axios.post(url, form, {
      headers: {
        ...form.getHeaders()
      }
    });
    console.log("Response:", JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error("Error:", err.response?.data || err.message);
  }
};

test();
