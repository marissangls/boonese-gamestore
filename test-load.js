import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    stages: [
        { duration: '15s', target: 50 }, // ramp-up 0 -> 50 VU
        { duration: '30s', target: 50 }, // steady 50 VU
        { duration: '15s', target: 0 },  // ramp-down 50 -> 0 VU
    ],
    thresholds: {
        http_req_duration: ['p(95)<250'], // 95% request < 250ms
        http_req_failed: ['rate<0.02'],   // error rate < 2%
    },
};

export default function () {
    const res = http.get('http://localhost:3030/games');

    check(res, {
        'status is 200': (r) => r.status === 200,
    });

    sleep(0.5);
}