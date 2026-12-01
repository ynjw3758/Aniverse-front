# 반려동물 건강관리 API 명세

## 1. 목적과 범위

이 문서는 `PetHealthPage` 건강관리 허브 UI에 필요한 Common 서비스 API를 정의한다.

- 대상 화면: `/pets/:petId/health`
- 기존 재사용 API: `GET api/me/pets/{petId}`
- 신규 범위: 건강 대시보드, 건강 일정, 건강 기록
- 관리 메뉴: 체중, 예방접종, 투약, 병원 방문

체중·예방접종·투약·병원 방문은 화면상 별도 메뉴이지만, 목록·상세·등록의 공통 흐름은 동일하다. 따라서 일정은 `scheduleType`, 기록은 `recordType`으로 구분하는 단일 API로 제공한다.

## 2. 호출 규칙

프론트는 Auth Gateway를 거쳐 Common 서비스로 요청한다.

```http
POST /Pets-social/gateway/api-proxy
Content-Type: application/json
Cookie: SID=...
Authorization: <access token>  // 기존 프론트 방식 사용 시
```

```json
{
  "service": "common",
  "endpoint": "api/me/pets/{petId}/health/dashboard",
  "method": "GET",
  "body": {}
}
```

모든 신규 API는 로그인 사용자가 소유한 반려동물만 조회·수정할 수 있어야 한다. `userId`는 프론트 body로 받지 않고 Gateway 인증 정보에서 추출한다.

성공 응답 형식:

```json
{
  "code": 200,
  "msg": "success",
  "data": {}
}
```

공통 오류 코드:

| HTTP | code 예시 | 의미 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 필수값, 날짜, 값 범위 검증 실패 |
| 401 | `UNAUTHORIZED` | 로그인 정보 없음 또는 만료 |
| 403 | `PET_ACCESS_DENIED` | 다른 사용자의 반려동물 접근 |
| 404 | `PET_NOT_FOUND` / `HEALTH_ITEM_NOT_FOUND` | 대상 없음 |
| 409 | `DUPLICATE_RECORD` | 중복 등록 정책 위반 시 |

## 3. 화면과 API 연결

| UI 영역/동작 | API | 비고 |
| --- | --- | --- |
| 상단 프로필, 이름, 종, 성별, 현재 체중 | `GET api/me/pets/{petId}` | 이미 프론트에 호출 코드 존재 |
| 다가오는 건강 일정 3건 | `GET api/me/pets/{petId}/health/dashboard` | `upcomingSchedules` |
| 최근 건강 기록 2건 | `GET api/me/pets/{petId}/health/dashboard` | `recentRecords` |
| 일정 추가 | `POST api/me/pets/{petId}/health/schedules` | 예방접종/투약/병원 방문/검진 |
| 전체 일정 보기 | `GET api/me/pets/{petId}/health/schedules` | 기간, 타입, 상태 필터 |
| 일정 행 상세·수정·취소·완료 | `GET/PATCH/DELETE api/me/pets/{petId}/health/schedules/{scheduleId}` | 완료 시 기록 생성 가능 |
| 기록 추가 | `POST api/me/pets/{petId}/health/records` | 일반 건강, 체중, 접종, 투약, 병원 방문 |
| 전체 기록 보기 | `GET api/me/pets/{petId}/health/records` | 타입, 기간 필터 |
| 기록 상세·수정·삭제 | `GET/PATCH/DELETE api/me/pets/{petId}/health/records/{recordId}` | |
| 체중 관리 카드 | records의 `recordType=WEIGHT` | 체중 추이는 별도 요약 API 사용 |
| 예방접종 카드 | schedules/records의 `VACCINATION` | |
| 투약 관리 카드 | schedules/records의 `MEDICATION` | |
| 병원 방문 카드 | schedules/records의 `HOSPITAL_VISIT` | |

## 4. 건강 대시보드

건강관리 첫 화면의 목록을 한 번에 채우는 읽기 전용 API다. 화면 진입 시 호출한다.

### `GET api/me/pets/{petId}/health/dashboard`

Gateway 요청:

```json
{
  "service": "common",
  "endpoint": "api/me/pets/550e8400-e29b-41d4-a716-446655440000/health/dashboard?upcomingLimit=3&recentRecordLimit=2",
  "method": "GET",
  "body": {}
}
```

| Query | 타입 | 기본값 | 설명 |
| --- | --- | ---: | --- |
| `upcomingLimit` | integer | 3 | 오늘 이후 예정 일정 개수, 최대 10 |
| `recentRecordLimit` | integer | 2 | 최근 기록 개수, 최대 10 |

응답 예시:

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "summary": {
      "currentWeightKg": 9.0,
      "lastWeightRecordedAt": "2026-09-25",
      "nextScheduleAt": "2026-10-12"
    },
    "upcomingSchedules": [
      {
        "scheduleId": "a161b1f7-81b4-4484-a5d8-1eb5ba28a981",
        "scheduleType": "VACCINATION",
        "scheduledAt": "2026-10-12",
        "title": "광견병 예방접종",
        "memo": "연 1회 필수 예방접종이에요.",
        "status": "SCHEDULED"
      }
    ],
    "recentRecords": [
      {
        "recordId": "5c1a4438-9671-4fe3-bd1a-f5c6551a80b1",
        "recordType": "GENERAL",
        "recordedAt": "2026-09-25",
        "title": "식욕 저하",
        "memo": "평소보다 사료를 조금만 먹어요. 저녁에는 식욕이 적었어요."
      }
    ]
  }
}
```

## 5. 건강 일정 API

건강 일정은 앞으로 해야 할 행동을 관리한다. 완료된 일정은 `COMPLETED`, 취소된 일정은 `CANCELED`로 상태 변경하고 삭제는 soft delete를 권장한다.

### 일정 타입과 상태

| 값 | 화면 표기 |
| --- | --- |
| `VACCINATION` | 예방접종 |
| `MEDICATION` | 투약 |
| `HOSPITAL_VISIT` | 병원 방문 |
| `CHECKUP` | 건강 검진 |
| `OTHER` | 기타 |

| 상태 | 의미 |
| --- | --- |
| `SCHEDULED` | 예정 |
| `COMPLETED` | 완료 |
| `CANCELED` | 취소 |

### `GET api/me/pets/{petId}/health/schedules`

전체 일정 보기 화면용 목록 API다.

| Query | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `from` | `YYYY-MM-DD` | 아니오 | 시작일 포함 |
| `to` | `YYYY-MM-DD` | 아니오 | 종료일 포함 |
| `scheduleType` | enum | 아니오 | 일정 타입 필터 |
| `status` | enum | 아니오 | 상태 필터 |
| `page` | integer | 아니오 | 기본 0 |
| `size` | integer | 아니오 | 기본 20, 최대 100 |

`data` 응답은 `items`, `page`, `size`, `totalElements`, `totalPages`를 포함한다. 각 `items` 원소는 대시보드의 `upcomingSchedules` 원소와 같고 `createdAt`, `updatedAt`을 추가한다.

### `POST api/me/pets/{petId}/health/schedules`

일정 추가 버튼용 API다.

```json
{
  "scheduleType": "MEDICATION",
  "scheduledAt": "2026-10-15",
  "title": "심장사상충 예방약",
  "memo": "매월 1회 투약",
  "details": {
    "medicationName": "심장사상충 예방약",
    "dose": "1정"
  }
}
```

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `scheduleType` | enum | 예 | 위 일정 타입 |
| `scheduledAt` | `YYYY-MM-DD` | 예 | 예정일 |
| `title` | string(100) | 예 | 목록 제목 |
| `memo` | string(1000) | 아니오 | 안내/메모 |
| `details` | object | 아니오 | 타입별 부가 정보 |

성공 시 `201 Created`와 생성된 일정 객체를 반환한다.

### `GET/PATCH/DELETE api/me/pets/{petId}/health/schedules/{scheduleId}`

- `GET`: 일정 상세 조회
- `PATCH`: `scheduledAt`, `title`, `memo`, `details`, `status`만 부분 수정
- `DELETE`: soft delete, 성공 시 `204 No Content`

`PATCH`로 `status=COMPLETED`가 된 일정은 필요하면 응답에 `suggestedRecord`를 포함해 프론트가 기록 생성 화면을 바로 열 수 있다.

## 6. 건강 기록 API

건강 기록은 관찰, 측정 또는 실제 발생한 건강 활동을 저장한다. 최근 건강 기록 목록과 각 관리 메뉴의 상세 목록을 모두 이 API로 제공한다.

### 기록 타입

| 값 | 화면/용도 |
| --- | --- |
| `GENERAL` | 식욕, 눈물, 배변, 증상 등 일반 건강 메모 |
| `WEIGHT` | 체중 측정 |
| `VACCINATION` | 예방접종 완료 이력 |
| `MEDICATION` | 실제 투약 이력 및 부작용 |
| `HOSPITAL_VISIT` | 병원 진료 이력 |

### `GET api/me/pets/{petId}/health/records`

| Query | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `recordType` | enum | 아니오 | 기록 타입 필터 |
| `from` | `YYYY-MM-DD` | 아니오 | 기록일 시작 |
| `to` | `YYYY-MM-DD` | 아니오 | 기록일 종료 |
| `page` | integer | 아니오 | 기본 0 |
| `size` | integer | 아니오 | 기본 20, 최대 100 |

응답의 `data`는 페이지 구조이며 각 `items`는 다음 공통 필드를 가진다.

```json
{
  "recordId": "5c1a4438-9671-4fe3-bd1a-f5c6551a80b1",
  "recordType": "WEIGHT",
  "recordedAt": "2026-09-25",
  "title": "체중 측정",
  "memo": "식사량은 평소와 같아요.",
  "details": {
    "weightKg": 9.0
  },
  "createdAt": "2026-09-25T10:15:00+09:00",
  "updatedAt": "2026-09-25T10:15:00+09:00"
}
```

### `POST api/me/pets/{petId}/health/records`

기록 추가 버튼용 API다.

```json
{
  "recordType": "GENERAL",
  "recordedAt": "2026-09-25",
  "title": "식욕 저하",
  "memo": "평소보다 사료를 조금만 먹어요. 저녁에는 식욕이 적었어요.",
  "details": {}
}
```

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `recordType` | enum | 예 | 기록 타입 |
| `recordedAt` | `YYYY-MM-DD` | 예 | 실제 기록/발생일 |
| `title` | string(100) | 예 | 목록 제목 |
| `memo` | string(2000) | 아니오 | 관찰 내용, 처방, 특이사항 |
| `details` | object | 예 | 타입별 데이터, 없으면 `{}` |
| `scheduleId` | UUID | 아니오 | 완료한 일정과 연결할 때 사용 |

성공 시 `201 Created`와 생성된 기록 객체를 반환한다.

### `GET/PATCH/DELETE api/me/pets/{petId}/health/records/{recordId}`

- `GET`: 기록 상세 조회
- `PATCH`: `recordedAt`, `title`, `memo`, `details` 부분 수정
- `DELETE`: soft delete, 성공 시 `204 No Content`

## 7. 타입별 `details` 계약

`details`는 타입마다 필드가 달라지는 영역이다. 백엔드는 타입별 필수값과 범위를 검증해야 한다.

| recordType | 필수 details | 선택 details |
| --- | --- | --- |
| `GENERAL` | 없음 | `symptoms: string[]`, `condition: string`, `bodyTemperatureC: number` |
| `WEIGHT` | `weightKg: number` | `bodyConditionScore: number`, `measurementNote: string` |
| `VACCINATION` | `vaccineName: string` | `manufacturer: string`, `lotNumber: string`, `nextDueDate: YYYY-MM-DD`, `clinicName: string` |
| `MEDICATION` | `medicationName: string` | `dose: string`, `route: string`, `adverseReaction: string`, `nextDoseAt: YYYY-MM-DD` |
| `HOSPITAL_VISIT` | `hospitalName: string` | `reason: string`, `diagnosis: string`, `treatment: string`, `nextVisitDate: YYYY-MM-DD`, `cost: number` |

체중 기록이 생성·수정되면 `user_pets.weight` 또는 별도 현재 체중 컬럼을 함께 갱신해 상단 프로필의 체중과 대시보드 `currentWeightKg`가 같은 값을 보도록 한다.

## 8. 체중 추이 API

체중 관리 상세 화면에서 기간별 차트가 필요하므로 목록 API와 별도로 제공한다.

### `GET api/me/pets/{petId}/health/weight-trend`

| Query | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `from` | `YYYY-MM-DD` | 아니오 | 기본 6개월 전 |
| `to` | `YYYY-MM-DD` | 아니오 | 기본 오늘 |

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "currentWeightKg": 9.0,
    "changeKg": 0.3,
    "points": [
      { "recordId": "...", "recordedAt": "2026-08-25", "weightKg": 8.7 },
      { "recordId": "...", "recordedAt": "2026-09-25", "weightKg": 9.0 }
    ]
  }
}
```

## 9. 백엔드 구현 우선순위

1. `GET health/dashboard`: 현재 건강관리 첫 화면의 목업 제거에 즉시 필요
2. `GET/POST health/schedules`: 일정 목록과 일정 추가 구현
3. `GET/POST health/records`: 최근 기록과 기록 추가 구현
4. 일정·기록 상세 수정/삭제 API
5. `GET health/weight-trend`: 체중 관리 상세 차트 구현 시 추가

첫 단계에서 프론트가 필요한 최소 구현은 대시보드, 일정 목록/등록, 기록 목록/등록이다. 상세 수정과 각 관리 메뉴 전용 화면은 이후 같은 리소스를 재사용해 확장한다.
