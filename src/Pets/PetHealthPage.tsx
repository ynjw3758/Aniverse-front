import { useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCalendarPlus,
  FaCalendarDays,
  FaClipboardList,
  FaDumbbell,
  FaHeartPulse,
  FaHospital,
  FaPaw,
  FaPills,
  FaStethoscope,
  FaSyringe,
  FaVenusMars,
  FaWeightScale,
  FaXmark,
  FaEllipsis,
  FaBell,
  FaMagnifyingGlass,
  FaLocationDot,
} from "react-icons/fa6";
import { PetLayoutContext } from "./PetLayout";
import { api } from "../API/Api";
import "./PetHealthPage.scss";

type HospitalOperatingInfo = {
  openTime?: string | null;
  closeTime?: string | null;
  breakStart?: string | null;
  breakEnd?: string | null;
  lastBookingTime?: string | null;
  timeZone?: string | null;
  isMock?: boolean;
};
type Hospital = { hospitalId: number; name: string; address?: string; phone?: string; isMock?: boolean; businessHours?: HospitalOperatingInfo | null };
type ExistingReservation = { reservationId: number; petId: string; time: string; status: "PENDING" | "CONFIRMED"; isConfirmed: boolean; canModify: boolean; version: number };

const HospitalOperatingDetails = ({ info }: { info?: HospitalOperatingInfo | null }) => (
  <span className="HealthSchedule_OperatingDetails">
    <span><small>영업시간</small><b>{info?.openTime && info?.closeTime ? `${info.openTime} ~ ${info.closeTime}` : "정보 없음"}</b></span>
    <span><small>점심·휴게시간</small><b>{info?.breakStart && info?.breakEnd ? `${info.breakStart} ~ ${info.breakEnd}` : "정보 없음"}</b></span>
    <span><small>마지막 예약 시간</small><b>{info?.lastBookingTime || "정보 없음"}</b></span>
  </span>
);

const scheduleItems = [
  { date: "10월 12일", day: "일", type: "예방접종", title: "광견병 예방접종", note: "연 1회 필수 예방접종이에요.", icon: FaSyringe },
  { date: "10월 15일", day: "수", type: "투약", title: "심장사상충 예방약", note: "매월 1회 투약이 필요해요.", icon: FaPills },
  { date: "10월 20일", day: "월", type: "병원 방문", title: "동물병원 재진", note: "피부 상태 체크를 위해 예약했어요.", icon: FaStethoscope },
];

const managementItems = [
  { title: "체중 관리", description: "체중 변화를 기록하고 관리해요.", icon: FaWeightScale },
  { title: "예방접종", description: "예방접종 일정을 관리해요.", icon: FaSyringe },
  { title: "투약 관리", description: "투약 일정과 복용 이력을 관리해요.", icon: FaPills },
  { title: "병원 방문", description: "병원 방문 기록을 관리해요.", icon: FaHospital },
];

const recentRecords = [
  { date: "9월 25일", day: "수", title: "식욕 저하", note: "평소보다 사료를 조금만 먹어요. 저녁에는 식욕이 적었어요." },
  { date: "9월 18일", day: "수", title: "눈물 증가", note: "오른쪽 눈에서 눈물이 평소보다 많이 보여요. 지속적으로 관찰이 필요합니다." },
];

const PetHealthPage = () => {
  const navigate = useNavigate();
  const { petId } = useParams();
  const { pet } = useOutletContext<PetLayoutContext>();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [hospitalQuery, setHospitalQuery] = useState("");
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [searchState, setSearchState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [bookingStep, setBookingStep] = useState<"search" | "date" | "confirm" | "success">("search");
  const [reservationId, setReservationId] = useState<number | null>(null);
  const submitLock = useRef(false);
  const [bookingPurpose, setBookingPurpose] = useState("예방접종");
  const [kind, setKind] = useState("예방접종");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [myReservations, setMyReservations] = useState<ExistingReservation[]>([]);
  const [reservationDetail, setReservationDetail] = useState<ExistingReservation | null>(null);
  const [modifyingReservation, setModifyingReservation] = useState<ExistingReservation | null>(null);
  const [memoAcknowledged, setMemoAcknowledged] = useState(false);
  const [availabilityState, setAvailabilityState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [memo, setMemo] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const todayInSeoul = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const requestedAt = date && time ? `${date}T${time}:00+09:00` : "";
  const validRequestedTime = Boolean(requestedAt && availabilityState === "done" && availableTimes.includes(time) && new Date(requestedAt).getTime() > Date.now());

  useEffect(() => {
    setTime("");
    setAvailableTimes([]);
    setMyReservations([]);
    setReservationDetail(null);
    setModifyingReservation(null);
    setMemoAcknowledged(false);
    if (!scheduleOpen || !selectedHospital || !date || date < todayInSeoul) {
      setAvailabilityState("idle");
      return;
    }

    let active = true;
    setAvailabilityState("loading");
    api.post("/gateway/api-proxy", {
      service: "common", endpoint: `api/hospitals/${selectedHospital.hospitalId}/available-times`,
      method: "GET", body: { date },
    }, { withCredentials: true }).then((response) => {
      if (!active) return;
      const data = response.data?.data;
      if (response.data?.code !== 200 || data?.hospitalId !== selectedHospital.hospitalId || data?.date !== date || !Array.isArray(data?.availableTimes) || !data.availableTimes.every((value: unknown) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value))) {
        throw new Error("Invalid availability response");
      }
      if (typeof data.hasMyReservation !== "boolean" || !Array.isArray(data.myReservations) || !data.myReservations.every((item: any) => typeof item?.reservationId === "number" && typeof item?.petId === "string" && typeof item?.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time) && (item.status === "PENDING" || item.status === "CONFIRMED") && typeof item.isConfirmed === "boolean" && typeof item.canModify === "boolean" && Number.isInteger(item.version) && item.version >= 0) || data.hasMyReservation !== (data.myReservations.length > 0)) {
        throw new Error("Invalid reservation information");
      }
      setAvailableTimes(data.availableTimes);
      setMyReservations(data.myReservations);
      setAvailabilityState("done");
    }).catch((error) => {
      if (!active) return;
      console.error("hospital availability fetch failed", error);
      setAvailabilityState("error");
    });
    return () => { active = false; };
  }, [scheduleOpen, selectedHospital?.hospitalId, date, todayInSeoul, availabilityRetry]);
  const submitReservation = async () => {
    if (bookingStep !== "confirm" || !petId || !selectedHospital || !validRequestedTime || submitLock.current || (modifyingReservation && (!modifyingReservation.canModify || !memoAcknowledged)) || (myReservations.length > 0 && !modifyingReservation)) return;
    const purposes: Record<string, string> = { "예방접종": "VACCINATION", "건강검진": "CHECKUP", "진료 · 상담": "CONSULTATION", "처방 · 투약 상담": "MEDICATION_CONSULTATION" };
    submitLock.current = true;
    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await api.post("/gateway/api-proxy", modifyingReservation ? {
        service: "common", endpoint: `api/me/pets/${modifyingReservation.petId}/hospital-reservations/${modifyingReservation.reservationId}`, method: "PATCH",
        body: { version: modifyingReservation.version, requestedAt, memo: memo.trim() || null },
      } : {
        service: "common", endpoint: `api/me/pets/${petId}/hospital-reservations`, method: "POST",
        body: { hospitalId: selectedHospital.hospitalId, purpose: purposes[bookingPurpose], requestedAt, memo: memo.trim() || null },
      }, { withCredentials: true });
      if (response.data?.code !== 200 || typeof response.data?.data?.reservationId !== "number" || response.data.data.status !== "PENDING") throw new Error("Invalid reservation response");
      setReservationId(response.data.data.reservationId);
      setBookingStep("success");
    } catch (error: any) {
      console.error("hospital reservation request failed", error);
      if (error?.response?.status === 409) {
        setMessage("예약 상태나 시간이 변경되었습니다. 최신 예약과 가능한 시간을 다시 확인해 주세요.");
        setTime("");
        setAvailableTimes([]);
        setAvailabilityState("idle");
        setBookingStep("date");
        setAvailabilityRetry((current) => current + 1);
      } else if (error?.response?.status === 400) {
        setMessage("예약 정보가 올바르지 않습니다. 날짜와 시간을 확인해 주세요.");
      } else if (error?.response?.status === 401 || error?.response?.status === 403) {
        setMessage("인증을 확인할 수 없습니다. 다시 로그인해 주세요.");
      } else {
        setMessage("예약 신청을 저장하지 못했습니다. 다시 시도해 주세요.");
      }
    } finally { submitLock.current = false; setIsSubmitting(false); }
  };

  const searchHospitals = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hospitalQuery.trim() || searchState === "loading") return;
    setSearchState("loading");
    setSelectedHospital(null);
    try {
      const response = await api.post("/gateway/api-proxy", {
        service: "common", endpoint: "api/hospitals", method: "GET",
        body: { keyword: hospitalQuery.trim(), page: 0, size: 20 },
      }, { withCredentials: true });
      if (response.data?.code !== 200 || !Array.isArray(response.data?.data?.items)) throw new Error("Invalid hospital response");
      setHospitals(response.data.data.items);
      setSearchState("done");
    } catch (error) {
      console.error("hospital search failed", error);
      setHospitals([]);
      setSearchState("error");
    }
  };

  const handleScheduleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (!title.trim() || !date || !time || !petId || isSubmitting) return;
    const types: Record<string, string> = { "예방접종": "VACCINATION", "투약": "MEDICATION", "병원 방문": "HOSPITAL_VISIT", "기타": "OTHER" };
    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await api.post("/gateway/api-proxy", {
        service: "common", endpoint: `api/me/pets/${petId}/health/schedules`, method: "POST",
        body: { scheduleType: types[kind], allDay: false, scheduledAt: `${date}T${time}:00+09:00`, title: title.trim(), memo: memo.trim() || null, details: {} },
      }, { withCredentials: true });
      if (![200, 201].includes(Number(response.data?.code)) || response.data?.data?.scheduleId == null) throw new Error("Invalid schedule response");
      setScheduleOpen(false);
      setSuccessMessage("건강 일정이 등록되었습니다.");
      setKind("예방접종"); setTitle(""); setDate(""); setTime(""); setMemo(""); setSubmitted(false);
    } catch (error) {
      console.error("health schedule registration failed", error);
      setMessage("일정을 등록하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.");
    } finally { setIsSubmitting(false); }
  };

  useEffect(() => {
    if (!scheduleOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !isSubmitting) setScheduleOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [scheduleOpen, isSubmitting]);

  return (
    <section className="PetHealthPage">
      <div className="PetHealthPage_Shell">
        <button type="button" className="PetHealthPage_Back" onClick={() => navigate(`/pets/${petId}`)}>
          <FaArrowLeft aria-hidden="true" /> {pet.name}에게 돌아가기
        </button>

        <header className="PetHealthPage_Hero">
          {pet.imageUrl ? <img src={pet.imageUrl} alt={`${pet.name} 프로필`} /> : <span className="PetHealthPage_EmptyImage" aria-label="프로필 사진 없음"><FaPaw /></span>}
          <div>
            <h1>{pet.name} 건강관리</h1>
            <p>{pet.name}의 건강 기록과 일정을 관리해요.</p>
            <ul aria-label={`${pet.name} 기본 정보`}>
              <li><FaPaw aria-hidden="true" /> {pet.categoryName} · {pet.breedName}</li>
              <li><FaVenusMars aria-hidden="true" /> {pet.gender}</li>
              <li><FaWeightScale aria-hidden="true" /> {pet.weight}</li>
            </ul>
          </div>
        </header>

        <section className="PetHealthPage_Section PetHealthPage_ScheduleSection">
          <header className="PetHealthPage_SectionHeader">
            <div>
              <span><FaCalendarDays aria-hidden="true" /></span>
              <div><h2>다가오는 건강 일정</h2><p>예정된 예방접종, 투약, 병원 방문 일정을 확인하세요.</p></div>
            </div>
            <div className="PetHealthPage_Actions"><button type="button" className="primary" onClick={() => { setBookingStep("search"); setScheduleOpen(true); setMessage(""); setSubmitted(false); setSelectedHospital(null); setHospitals([]); setSearchState("idle"); setHospitalQuery(""); setDate(""); setTime(""); setMemo(""); setReservationId(null); }}><FaCalendarPlus aria-hidden="true" /> 병원 예약</button><button type="button" className="secondary">전체 일정 보기 <FaArrowRight aria-hidden="true" /></button></div>
          </header>
          {successMessage && <p role="status">{successMessage}</p>}
          <div className="PetHealthPage_List" role="list">
            {scheduleItems.map(({ date, day, type, title, note, icon: Icon }) => <article key={title} role="listitem">
              <time>{date}<small>({day})</small></time>
              <span className="PetHealthPage_Type"><Icon aria-hidden="true" /> {type}</span>
              <strong>{title}</strong><p>{note}</p><em>예정</em><FaArrowRight aria-hidden="true" />
            </article>)}
          </div>
        </section>

        <section className="PetHealthPage_Section PetHealthPage_ManagementSection">
          <header className="PetHealthPage_SectionHeader">
            <div><span><FaHeartPulse aria-hidden="true" /></span><div><h2>건강 관리</h2><p>{pet.name}의 건강을 체계적으로 관리해보세요.</p></div></div>
          </header>
          <div className="PetHealthPage_ManagementGrid">
            {managementItems.map(({ title, description, icon: Icon }) => <button type="button" key={title}>
              <span><Icon aria-hidden="true" /></span><div><strong>{title}</strong><small>{description}</small></div><FaArrowRight aria-hidden="true" />
            </button>)}
          </div>
        </section>

        <section className="PetHealthPage_Section PetHealthPage_RecordSection">
          <header className="PetHealthPage_SectionHeader">
            <div><span><FaClipboardList aria-hidden="true" /></span><div><h2>최근 건강 기록</h2><p>최근 등록한 건강 기록을 확인하세요.</p></div></div>
            <div className="PetHealthPage_Actions"><button type="button" className="primary"><FaDumbbell aria-hidden="true" /> 기록 추가</button><button type="button" className="secondary">전체 기록 보기 <FaArrowRight aria-hidden="true" /></button></div>
          </header>
          <div className="PetHealthPage_List" role="list">
            {recentRecords.map(({ date, day, title, note }) => <article key={title} role="listitem">
              <time>{date}<small>({day})</small></time><span className="PetHealthPage_Type"><FaClipboardList aria-hidden="true" /> 건강 기록</span><strong>{title}</strong><p>{note}</p><FaArrowRight aria-hidden="true" />
            </article>)}
          </div>
        </section>
      </div>
      {scheduleOpen && <div className="HealthSchedule_Backdrop" onClick={() => { if (!isSubmitting) setScheduleOpen(false); }}>
        <section className="HealthSchedule_Drawer" role="dialog" aria-modal="true" aria-labelledby="schedule-title" onClick={(event) => event.stopPropagation()}>
          <header className="HealthSchedule_Header"><div><h2 id="schedule-title">건강 일정 추가</h2><div className="HealthSchedule_Pet">{pet.imageUrl ? <img src={pet.imageUrl} alt={`${pet.name} 프로필`} /> : <span className="HealthSchedule_Avatar" aria-label="프로필 사진 없음"><FaPaw /></span>}<strong>{pet.name}</strong><span>{pet.categoryName} · {pet.breedName}</span></div></div><button type="button" aria-label="닫기" disabled={isSubmitting} onClick={() => setScheduleOpen(false)}><FaXmark /></button></header>
          {true ? <form onSubmit={searchHospitals}>
            <div className="HealthSchedule_Fields">
              {bookingStep === "search" ? <>
              <fieldset><legend>예약 목적 <em>*</em></legend><div className="HealthSchedule_Types">{[{label:"예방접종",icon:FaSyringe},{label:"건강검진",icon:FaHeartPulse},{label:"진료 · 상담",icon:FaStethoscope},{label:"처방 · 투약 상담",icon:FaPills}].map(({label,icon:Icon}) => <button type="button" key={label} className={bookingPurpose === label ? "selected" : ""} aria-pressed={bookingPurpose === label} onClick={() => setBookingPurpose(label)}><Icon /><span>{label}</span></button>)}</div></fieldset>
              <div className="HealthSchedule_Hospital"><label htmlFor="hospital-search">병원 선택 <em>*</em></label><p>방문할 동물병원을 검색하고 선택해 주세요.</p><div className="HealthSchedule_Search"><FaLocationDot aria-hidden="true" /><input id="hospital-search" value={hospitalQuery} onChange={(event) => { setHospitalQuery(event.target.value); setSelectedHospital(null); setSearchState("idle"); }} placeholder="병원명 또는 지역(동, 구 등)을 입력하세요." /><button type="submit" aria-label="병원 검색"><FaMagnifyingGlass /></button></div></div>
              {searchState === "loading" && <div className="HealthSchedule_SearchLoading" role="status" aria-label="병원 검색 중" aria-busy="true"><div className="HealthSchedule_LoadingHeading"><span className="HealthSchedule_LoadingSpinner" aria-hidden="true" /><strong>병원을 찾고 있어요</strong></div><div className="HealthSchedule_LoadingCards" aria-hidden="true">{[0, 1].map((item) => <div className="HealthSchedule_LoadingCard" key={item}><span className="HealthSchedule_Skeleton HealthSchedule_SkeletonTitle" /><span className="HealthSchedule_Skeleton HealthSchedule_SkeletonAddress" /><span className="HealthSchedule_Skeleton HealthSchedule_SkeletonPhone" /><div className="HealthSchedule_SkeletonColumns"><span className="HealthSchedule_Skeleton" /><span className="HealthSchedule_Skeleton" /><span className="HealthSchedule_Skeleton" /></div></div>)}</div></div>}
              {searchState === "error" && <p role="alert">병원 정보를 불러오지 못했습니다. 다시 시도해 주세요.</p>}
              {searchState === "done" && <div><strong>검색 결과 {hospitals.length}건</strong>{hospitals.length === 0 && <p>검색 결과가 없습니다. 다른 병원명이나 지역으로 검색해 주세요.</p>}<div className="HealthSchedule_Results">{hospitals.map((hospital) => <button type="button" key={hospital.hospitalId} className={selectedHospital?.hospitalId === hospital.hospitalId ? "selected" : ""} aria-pressed={selectedHospital?.hospitalId === hospital.hospitalId} onClick={() => setSelectedHospital(hospital)}><strong>{hospital.name}</strong><span>{hospital.address || "주소 정보 없음"}</span><span>{hospital.phone || "연락처 정보 없음"}</span><HospitalOperatingDetails info={hospital.businessHours} /></button>)}</div></div>}
              </> : bookingStep === "date" ? <><div className="HealthSchedule_SelectedHospital"><strong>{selectedHospital?.name}</strong><span>{selectedHospital?.address}</span><span>{selectedHospital?.phone}</span><button type="button" onClick={() => setBookingStep("search")}>병원 변경</button></div><div><strong>예약 목적</strong><p>{bookingPurpose}</p></div><label>희망 방문 날짜 <em>*</em><input type="date" min={todayInSeoul} value={date} onChange={(event) => { setTime(""); setAvailableTimes([]); setMyReservations([]); setReservationDetail(null); setAvailabilityState("idle"); setDate(event.target.value); }} aria-invalid={Boolean(date && date < todayInSeoul)} />{date && date < todayInSeoul && <small className="HealthSchedule_Error" role="alert">오늘 이후 날짜를 선택해 주세요.</small>}</label>{availabilityState === "done" && myReservations.length > 0 && <section className="HealthSchedule_ExistingReservations" aria-label="기존 예약 안내"><strong>이 날짜에 이미 예약이 있어요.</strong>{message && <p role="alert" className="HealthSchedule_Error">{message}</p>}<ul>{myReservations.map((reservation) => <li key={reservation.reservationId}><span>{reservation.time} · {reservation.status === "PENDING" ? "신청 정보 저장됨" : "예약 확정"}{reservation.petId !== petId ? " · 다른 반려동물" : ""}</span><button type="button" onClick={() => { setModifyingReservation(null); setTime(""); setMemoAcknowledged(false); setReservationDetail((current) => current?.reservationId === reservation.reservationId ? null : reservation); }} aria-expanded={reservationDetail?.reservationId === reservation.reservationId}>예약 상세 보기</button></li>)}</ul>{reservationDetail && <div className="HealthSchedule_ExistingDetail"><strong>예약 정보</strong><span>병원: {selectedHospital?.name}</span><span>방문 일시: {date} {reservationDetail.time}</span><span>상태: {reservationDetail.status === "PENDING" ? "신청 정보 저장됨 (병원 접수 전)" : "예약 확정"}</span><span>예약 번호: {reservationDetail.reservationId}</span><span>{reservationDetail.petId === petId ? "현재 반려동물의 예약" : "같은 계정의 다른 반려동물 예약"}</span>{reservationDetail.canModify ? <button type="button" onClick={() => { setModifyingReservation(reservationDetail); setTime(""); setMemo(""); setMemoAcknowledged(false); setMessage(""); }}>예약 변경하기</button> : <span>현재 예약은 변경할 수 없습니다.</span>}</div>}</section>}{(myReservations.length === 0 || modifyingReservation) && <><div className="HealthSchedule_Availability"><strong>예약 가능 시간 <em>*</em></strong>{message && <p role="alert" className="HealthSchedule_Error">{message}</p>}{!date && <p className="HealthSchedule_Notice">날짜를 먼저 선택해 주세요.</p>}{availabilityState === "loading" && <p role="status" className="HealthSchedule_Notice">예약 가능 시간을 불러오는 중입니다.</p>}{availabilityState === "error" && <p role="alert" className="HealthSchedule_Error">예약 가능 시간을 불러오지 못했습니다. <button type="button" onClick={() => setAvailabilityRetry((current) => current + 1)}>다시 시도</button></p>}{availabilityState === "done" && availableTimes.length === 0 && <p role="status" className="HealthSchedule_Notice">선택한 날짜에 예약 가능한 시간이 없습니다.</p>}{availabilityState === "done" && availableTimes.length > 0 && <div className="HealthSchedule_TimeGrid" role="group" aria-label="예약 가능 시간">{availableTimes.map((value) => <button type="button" key={value} className={time === value ? "selected" : ""} aria-pressed={time === value} onClick={() => setTime((current) => current === value ? "" : value)}>{value}</button>)}</div>}</div>{date && time && !validRequestedTime && <p role="alert" className="HealthSchedule_Error">미래 날짜와 시간을 선택해 주세요.</p>}<label>메모 <span>(선택)</span><textarea maxLength={1000} value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="병원에 전달할 내용을 입력해 주세요." /><small className="HealthSchedule_Count">{memo.length} / 1000</small></label>{modifyingReservation && <label><input type="checkbox" checked={memoAcknowledged} onChange={(event) => setMemoAcknowledged(event.target.checked)} /> 기존 메모를 불러올 수 없습니다. 입력한 내용으로 대체하며 비워두면 삭제됩니다.</label>}</>}</> : <><div className="HealthSchedule_SelectedHospital"><strong>{bookingStep === "success" ? (modifyingReservation ? "예약 변경이 저장되었습니다" : "신청 정보가 저장되었습니다") : (modifyingReservation ? "예약 변경 확인" : "예약 정보 확인")}</strong>{bookingStep === "success" && <span>병원에 접수되거나 예약이 확정된 상태가 아닙니다.</span>}<span>병원: {selectedHospital?.name}{selectedHospital?.isMock ? " (테스트 병원)" : ""}</span>{!modifyingReservation && <span>예약 목적: {bookingPurpose}</span>}<span>희망 일시: {date} {time}</span><span>메모: {memo || "없음"}</span>{reservationId !== null && <span>신청 번호: {reservationId}</span>}</div>{selectedHospital?.isMock && <p className="HealthSchedule_Notice">테스트 병원이므로 실제 병원에 예약이 전달되지 않습니다.</p>}{message && <p className="HealthSchedule_Error" role="alert">{message}</p>}</>}
            </div>
            <footer><button type="button" disabled={isSubmitting} onClick={() => { if (bookingStep === "search" || bookingStep === "success") setScheduleOpen(false); else { setMessage(""); setBookingStep(bookingStep === "confirm" ? "date" : "search"); } }}>{bookingStep === "success" ? "닫기" : bookingStep === "search" ? "취소" : "이전"}</button>{bookingStep !== "success" && <button type="button" disabled={isSubmitting || (bookingStep === "search" ? !selectedHospital : !validRequestedTime || (myReservations.length > 0 && !modifyingReservation) || (Boolean(modifyingReservation) && !memoAcknowledged))} onClick={() => { if (bookingStep === "search") setBookingStep("date"); else if (bookingStep === "date") setBookingStep("confirm"); else void submitReservation(); }}>{isSubmitting ? "신청 중..." : bookingStep === "confirm" ? (modifyingReservation ? "변경 저장" : "예약 신청") : "다음"}</button>}</footer>
          </form> : <form onSubmit={handleScheduleSubmit} noValidate>
            <div className="HealthSchedule_Fields">
              <fieldset><legend>일정 종류 <em>*</em></legend><div className="HealthSchedule_Types">{[{label:"예방접종",icon:FaSyringe},{label:"투약",icon:FaPills},{label:"병원 방문",icon:FaStethoscope},{label:"기타",icon:FaEllipsis}].map(({label,icon:Icon}) => <button type="button" key={label} className={kind === label ? "selected" : ""} aria-pressed={kind === label} onClick={() => setKind(label)}><Icon /><span>{label}</span></button>)}</div></fieldset>
              <label>일정 제목 <em>*</em><input maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="예: 광견병 예방접종" aria-invalid={submitted && !title.trim()} />{submitted && !title.trim() && <small className="HealthSchedule_Error">일정 제목을 입력해 주세요.</small>}</label>
              <div className="HealthSchedule_Row"><label>날짜 <em>*</em><input type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-invalid={submitted && !date} />{submitted && !date && <small className="HealthSchedule_Error">날짜를 선택해 주세요.</small>}</label><label>시간 <em>*</em><select value={time} onChange={(event) => setTime(event.target.value)} aria-invalid={submitted && !time}><option value="">시간을 선택해 주세요</option>{Array.from({ length: 21 }, (_, index) => { const value = `${String(9 + Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`; return <option key={value} value={value}>{value}</option>; })}</select>{submitted && !time && <small className="HealthSchedule_Error">시간을 선택해 주세요.</small>}</label></div>
              <label>메모 <span>(선택)</span><textarea maxLength={200} value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="병원에 전달할 내용이나 일정 메모를 입력해 주세요." /><small className="HealthSchedule_Count">{memo.length} / 200</small></label>
              <div className="HealthSchedule_Reminder"><div><strong><FaBell /> 알림 설정</strong><span>준비 중</span></div></div>
              {message && <p role="status" className="HealthSchedule_Error">{message}</p>}
            </div>
            <footer><button type="button" disabled={isSubmitting} onClick={() => setScheduleOpen(false)}>취소</button><button type="submit" disabled={isSubmitting}>{isSubmitting ? "등록 중..." : "일정 등록"}</button></footer>
          </form>}
        </section>
      </div>}
    </section>
  );
};

export default PetHealthPage;
