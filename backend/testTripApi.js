import axios from 'axios';

const test = async () => {
    try {
        const res = await axios.post('http://localhost:5000/api/trip/estimate', {
            from_city: 'Bangalore',
            to_city: 'Mysore',
            days: 2
        });
        console.log("Trip Estimate Response:", JSON.stringify(res.data, null, 2));
    } catch (err) {
        console.error("Test failed:", err.response?.data || err.message);
    }
};

test();
