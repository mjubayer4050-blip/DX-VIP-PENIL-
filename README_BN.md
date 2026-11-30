# VP Link Protection Gateway (নিজের ডোমেইনের জন্য)

## এটি কী করে
- আপনার অনুমোদিত HTTPS ডোমেইনের URL-ই গ্রহণ করে।
- তৈরি করা লিংকে HMAC সিগনেচার ও ১০ মিনিটের মেয়াদ যোগ করে।
- পরিবর্তিত বা মেয়াদোত্তীর্ণ লিংক প্রত্যাখ্যান করে।
- সাধারণ rate limit ও Helmet security headers চালু রাখে।

**সীমাবদ্ধতা:** এটি VP Link Shortener-এর সার্ভার বা Telegram bot পরিবর্তন করে না। এটি কোনো bypass bot-কে শতভাগ আটকায় না। VP-এর URL-কে এই gateway দিয়ে রক্ষা করতে হলে VP-এর অনুমতি/সমর্থন এবং আপনার নিজের নিয়ন্ত্রণে থাকা domain/server প্রয়োজন। অন্যের bot বা service পরিবর্তন করার উপায় এটি নয়।

## চালানোর নিয়ম
1. Node.js 18 বা নতুন সংস্করণসহ hosting/server নিন।
2. এই ZIP extract করুন।
3. ফোল্ডারে terminal খুলে চালান: `npm install`
4. `.env.example` কপি করে `.env` নাম দিন।
5. `.env`-এ নিজের মান বসান:
   - `ADMIN_KEY`: লম্বা, অনুমান করা কঠিন গোপন মান
   - `SIGNING_SECRET`: অন্তত ৩২ অক্ষরের এলোমেলো গোপন মান
   - `BASE_URL`: hosting থেকে পাওয়া HTTPS ঠিকানা
   - `ALLOWED_HOSTS`: শুধু আপনার নিয়ন্ত্রণে থাকা hostname
6. চালান: `npm start`

## সুরক্ষিত লিংক তৈরি
POST `/create` এ JSON পাঠান:
`{"url":"https://yourdomain.example/page"}`

Header:
`x-admin-key: আপনার_ADMIN_KEY`

শুধু নিজের অনুমোদিত backend থেকে এই endpoint কল করুন। ADMIN_KEY কখনো browser/app-এর public code-এ রাখবেন না।

## গুরুত্বপূর্ণ নিরাপত্তা
- `.env` বা secret কাউকে পাঠাবেন না; GitHub-এ upload করবেন না।
- HTTPS hosting ব্যবহার করুন।
- শুধু নিজের নিয়ন্ত্রণে থাকা domain `ALLOWED_HOSTS`-এ রাখুন।
- এই নমুনায় লিংক ১০ মিনিট বৈধ এবং একই লিংক মেয়াদের মধ্যে একাধিকবার খোলা যেতে পারে।
- বাস্তব ব্যবহারের আগে authentication, logging, abuse monitoring এবং প্রয়োজনমতো database-ভিত্তিক one-time token যোগ করুন।
