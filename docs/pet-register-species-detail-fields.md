# 반려동물 등록 종별 상세 정보 필드

반려동물 등록 화면 Step 2에서 `selectedSpecies`에 따라 `speciesDetail`에 저장되는 입력 데이터 기준입니다.

## 공통 payload 기준

```ts
{
  name: string;
  categoryId: number | null;
  categoryCode: string;
  breedId: number | null;
  customBreedName: string | null;
  gender: string;
  birthDate: string;
  estimatedAge: number | null;
  neuteredStatus: string;
  description: string;
  speciesDetail: Record<string, string | number | null>;
}
```

## 강아지

| key | label | type | options |
| --- | --- | --- | --- |
| `walk` | 산책 여부 | segmented | 매일, 가끔, 거의 안 함 |
| `activityLevel` | 활동량 | select | 낮음, 보통, 높음 |
| `sociability` | 사회성 | select | 낯가림, 보통, 사교적 |
| `vaccination` | 예방접종 상태 | select | 완료, 진행 중, 미접종, 모름 |
| `training` | 훈련 상태 | select | 기본 훈련 완료, 훈련 중, 미훈련 |

## 고양이

| key | label | type | options |
| --- | --- | --- | --- |
| `livingType` | 실내/실외 여부 | segmented | 실내, 실외, 혼합 |
| `litterType` | 화장실 종류 | select | 응고형 모래, 두부 모래, 펠렛, 기타 |
| `grooming` | 털 관리 | select | 자주 필요, 보통, 적게 필요 |
| `activity` | 활동성 | select | 낮음, 보통, 높음 |
| `personality` | 성격 | text | 직접 입력 |

## 조류

| key | label | type | options |
| --- | --- | --- | --- |
| `flight` | 비행 가능 여부 | segmented | 가능, 제한, 불가 |
| `activeTime` | 활동 시간 | select | 오전, 오후, 저녁, 불규칙 |
| `noiseSensitivity` | 소음 민감도 | select | 낮음, 보통, 높음 |
| `feedType` | 먹이 종류 | text | 직접 입력 |
| `sociability` | 사회성 | select | 낯가림, 보통, 사교적 |

## 파충류

| key | label | type | options |
| --- | --- | --- | --- |
| `temperature` | 사육장 온도 | number | `°C` |
| `humidity` | 습도 | number | `%` |
| `uvb` | UVB 사용 여부 | segmented | 사용, 미사용 |
| `shedding` | 탈피 상태 | select | 정상, 탈피 중, 문제 있음, 모름 |
| `feedType` | 먹이 종류 | text | 직접 입력 |
| `terrariumType` | 사육장 타입 | select | 건계, 습계, 수생, 반수생, 기타 |

## 어류

| key | label | type | options |
| --- | --- | --- | --- |
| `tankSize` | 수조 크기 | text | 직접 입력 |
| `waterType` | 수질 타입 | select | 담수, 해수, 기수 |
| `waterTemperature` | 수온 | number | `°C` |
| `communityTank` | 합사 여부 | segmented | 단독, 합사, 예정 |
| `filter` | 여과기 사용 여부 | segmented | 사용, 미사용 |

## 소동물

| key | label | type | options |
| --- | --- | --- | --- |
| `cageType` | 케이지 종류 | text | 직접 입력 |
| `activeTime` | 활동 시간 | select | 주간, 야간, 불규칙 |
| `handling` | 핸들링 가능 여부 | segmented | 가능, 연습 중, 어려움 |
| `feedType` | 먹이 종류 | text | 직접 입력 |
| `sociability` | 사회성 | select | 낯가림, 보통, 사교적 |

## 곤충

| key | label | type | options |
| --- | --- | --- | --- |
| `caseType` | 사육통 종류 | text | 직접 입력 |
| `temperature` | 온도 | number | `°C` |
| `humidity` | 습도 | number | `%` |
| `feedType` | 먹이 종류 | text | 직접 입력 |
| `growthStage` | 성장 단계 | select | 알, 유충, 번데기, 성체 |

## 기타

| key | label | type | options |
| --- | --- | --- | --- |
| `environment` | 생활 환경 | textarea | 직접 입력 |
| `carePoint` | 주요 관리 포인트 | textarea | 직접 입력 |
| `feedType` | 먹이 종류 | text | 직접 입력 |
| `notes` | 특이사항 | textarea | 직접 입력 |

## speciesDetail 예시

```json
{
  "categoryCode": "reptile",
  "breedId": 71,
  "customBreedName": null,
  "speciesDetail": {
    "temperature": 28,
    "humidity": 45,
    "uvb": "사용",
    "shedding": "정상",
    "feedType": "밀웜, 귀뚜라미",
    "terrariumType": "건계"
  }
}
```
