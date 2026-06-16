# Roles management

## List roles

**Request**

```
curl 'http://localhost:8000/api/role' \
  -H 'Accept: */*' \
  -H 'Accept-Language: en-US,en;q=0.9,vi;q=0.8' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Content-Type: application/json;charset=utf-8' \
  -b 'UUID=de596a0e-88cf-4e9c-9f02-f9bbbd77f9aa; token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Referer: http://localhost:8000/dash/settings/roles/'
```

**Response**

```
{
    "data": [
        {
            "id": 1,
            "name": "Admin",
            "root": true,
            "rule": "",
            "created_at": "2025-02-04T11:08:06Z"
        },
        {
            "id": 2,
            "name": "User",
            "rule": "",
            "created_at": "2025-02-04T11:08:06Z"
        },
        {
            "id": 3,
            "name": "Guest",
            "rule": "",
            "created_at": "2025-02-04T11:08:06Z",
            "updated_at": "2025-12-05T08:56:00Z"
        }
    ]
}
```

## Role detail

**Request**

```
curl 'http://localhost:8000/api/role/2' \
  -H 'Accept: */*' \
  -H 'Accept-Language: en-US,en;q=0.9,vi;q=0.8' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Cache-Control: max-age=0' \
  -H 'Connection: keep-alive' \
  -H 'Content-Type: application/json;charset=utf-8' \
  -b 'UUID=de596a0e-88cf-4e9c-9f02-f9bbbd77f9aa; token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Referer: http://localhost:8000/dash/settings/roles/edit/?id=2'
```

**Response**

```
{
    "data": {
        "id": 2,
        "name": "User",
        "permissions": [
            {
                "id": 9,
                "role_id": 2,
                "resource": "api.auth.local.login",
                "value": "allow",
                "created_at": "2025-12-16T11:58:51Z"
            },
            {
                "id": 10,
                "role_id": 2,
                "resource": "api.auth.local.register",
                "value": "allow",
                "created_at": "2025-12-16T11:58:51Z"
            },
            {
                "id": 11,
                "role_id": 2,
                "resource": "api.auth.local.activate/send",
                "value": "allow",
                "created_at": "2025-12-16T11:58:51Z"
            },
            {
                "id": 12,
                "role_id": 2,
                "resource": "api.schema.list",
                "value": "allow",
                "created_at": "2025-12-16T11:58:51Z"
            },
            {
                "id": 13,
                "role_id": 2,
                "resource": "api.schema.create",
                "value": "allow",
                "created_at": "2025-12-16T11:58:51Z"
            },
            {
                "id": 14,
                "role_id": 2,
                "resource": "api.schema.update",
                "value": "allow",
                "created_at": "2025-12-16T11:58:51Z"
            }
        ],
        "rule": "",
        "created_at": "2025-02-04T11:08:06Z",
        "updated_at": "2025-12-16T11:58:51Z"
    }
}
```

### Get role users (users connected to the role)

**Request**

```
curl 'http://localhost:8000/api/content/user?limit=20&page=1&select=id%2Cusername&filter=%7B%22roles.id%22%3A2%7D' \
  -H 'Accept: */*' \
  -H 'Accept-Language: en-US,en;q=0.9,vi;q=0.8' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Cache-Control: max-age=0' \
  -H 'Connection: keep-alive' \
  -H 'Content-Type: application/json;charset=utf-8' \
  -b 'UUID=de596a0e-88cf-4e9c-9f02-f9bbbd77f9aa; token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Referer: http://localhost:8000/dash/settings/roles/edit/?id=2'
```

**Response**

```
{
    "data": {
        "total": 2,
        "per_page": 20,
        "current_page": 1,
        "last_page": 1,
        "items": [
            {
                "id": 2,
                "username": "user03"
            },
            {
                "id": 1,
                "username": "admin"
            }
        ]
    }
}
```

### Get available users (users not connected to the role)

**Request**

```
http://localhost:8000/api/content/user?limit=20&page=1&select=id%2Cusername&filter={%22username%22:{%22$like%22:%22%a%%22},%22roles.id%22:{%22$neq%22:2}}
```

**Response**
the same as the response of the get role users

## Update role

**Request**

```
curl 'http://localhost:8000/api/role/2' \
  -X 'PUT' \
  -H 'Accept: */*' \
  -H 'Accept-Language: en-US,en;q=0.9,vi;q=0.8' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Cache-Control: max-age=0' \
  -H 'Connection: keep-alive' \
  -H 'Content-Type: application/json;charset=utf-8' \
  -b 'UUID=de596a0e-88cf-4e9c-9f02-f9bbbd77f9aa; token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Origin: http://localhost:8000' \
  -H 'Referer: http://localhost:8000/dash/settings/roles/edit/?id=2' \
  --data-raw '{"name":"User","rule":"","permissions":[{"resource":"api.auth.local.login","value":"allow"},{"resource":"api.auth.local.register","value":"allow"},{"resource":"api.auth.local.activate/send","value":"allow"},{"resource":"api.schema.list","value":"allow"},{"resource":"api.schema.create","value":"allow"},{"resource":"api.schema.update","value":"allow"}],"$add":{"users":[{"id":1}]}}'
```

## Create role

**Request**

```
curl 'http://localhost:8000/api/role' \
  -H 'Accept: */*' \
  -H 'Accept-Language: en-US,en;q=0.9,vi;q=0.8' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Cache-Control: max-age=0' \
  -H 'Connection: keep-alive' \
  -H 'Content-Type: application/json;charset=utf-8' \
  -b 'UUID=de596a0e-88cf-4e9c-9f02-f9bbbd77f9aa; token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJGYXN0U2NoZW1hIHRlc3QgYXBwIiwiZXhwIjoxNzY2NDkwNjAwLCJ1c2VyIjp7ImlkIjoxLCJ1c2VybmFtZSI6ImFkbWluIiwiZW1haWwiOiJhZG1pbkBsb2NhbC5sdGQiLCJhY3RpdmUiOnRydWUsInByb3ZpZGVyIjoibG9jYWwiLCJyb2xlX2lkcyI6WzFdfX0.HIC-bEWwROQTmXgnQwnjb9PM6uMxqDauTpNfcvlpcXA' \
  -H 'Origin: http://localhost:8000' \
  -H 'Referer: http://localhost:8000/dash/settings/roles/edit/' \
  -H 'Sec-Fetch-Dest: empty' \
  -H 'Sec-Fetch-Mode: cors' \
  -H 'Sec-Fetch-Site: same-origin' \
  -H 'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' \
  -H 'sec-ch-ua: "Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"' \
  -H 'sec-ch-ua-mobile: ?0' \
  -H 'sec-ch-ua-platform: "Windows"' \
  --data-raw '{"name":"test","description":"","root":false,"rule":"","permissions":[]}'
```

**Response**

```
{"data":{"id":4,"name":"test","rule":"","created_at":"2025-12-16T12:05:11Z"}}
```
