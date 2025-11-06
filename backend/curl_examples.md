1) Create activity
curl -X POST http://localhost:4000/api/activities -H "Content-Type: application/json" -d '{"title":"Test Poll","options":["A","B","C"]}'

2) Start activity
curl -X POST http://localhost:4000/api/activities/<id>/start

3) Student submit
curl -X POST http://localhost:4000/api/activities/<id>/submit -H "Content-Type: application/json" -d '{"option":"A","student_id":"U1234567","user_name":"Alice"}'
