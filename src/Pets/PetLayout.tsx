import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { FaBell, FaChevronDown, FaChevronRight } from "react-icons/fa6";
import { api } from "../API/Api";
import petBuddyLogo from "../assets/images/petbuddy_logo.svg";
import defaultProfileImage from "../assets/images/baseimg.png";
import "./PetLayout.scss";

export type PetDetailItem = {
  label: string;
  value: string;
};

export type PetDetailState = {
  imageUrl?: string;
  name?: string;
  categoryName?: string;
  breedName?: string;
  gender?: string;
  weight?: string;
  description?: string;
  birthOrAge?: string;
  careStartDate?: string;
  neuteredStatus?: string;
  speciesInfo?: PetDetailItem[];
};

export type PetLayoutContext = {
  pet: Required<PetDetailState>;
};

type SpeciesDetailDisplayItem = {
  key: string;
  labelKo: string;
  value: string;
  valueLabelKo: string;
};

type PetDetailApiData = {
  petId?: string;
  name?: string;
  categoryName?: string;
  breedName?: string;
  gender?: string;
  birthDate?: string;
  estimatedAge?: number | null;
  careStartDate?: string;
  neuteredStatus?: string;
  weight?: string | number | null;
  description?: string;
  profileImageUrl?: string;
  speciesDetailDisplay?: SpeciesDetailDisplayItem[];
};

const defaultPet: Required<PetDetailState> = {
  imageUrl: "",
  name: "망돌이",
  categoryName: "강아지",
  breedName: "슈나우저",
  gender: "수컷",
  weight: "2kg",
  description: "호기심 많고 산책을 좋아해요.",
  birthOrAge: "2024.05.10",
  careStartDate: "2026.06.01",
  neuteredStatus: "완료",
  speciesInfo: [
    { label: "산책", value: "매일" },
    { label: "활동량", value: "높음" },
    { label: "사회성", value: "낯가림" },
    { label: "예방접종", value: "완료" },
    { label: "훈련 상태", value: "기본 훈련 완료" },
  ],
};

const toDisplayDate = (value?: string) => value ? value.replace(/-/g, ".") : "";

const isUuid = (value?: string) => Boolean(
  value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
);

const toDisplayWeight = (value?: string | number | null) => {
  if (value === null || value === undefined || value === "") return "";
  const text = String(value);
  return text.endsWith("kg") ? text : `${text}kg`;
};

const toPetDetailState = (data: PetDetailApiData, fallback: Required<PetDetailState>): Required<PetDetailState> => ({
  imageUrl: data.profileImageUrl || fallback.imageUrl,
  name: data.name || fallback.name,
  categoryName: data.categoryName || fallback.categoryName,
  breedName: data.breedName || fallback.breedName,
  gender: data.gender || fallback.gender,
  weight: toDisplayWeight(data.weight) || fallback.weight,
  description: data.description || fallback.description,
  birthOrAge: toDisplayDate(data.birthDate) || (data.estimatedAge ? `${data.estimatedAge}살` : fallback.birthOrAge),
  careStartDate: toDisplayDate(data.careStartDate) || fallback.careStartDate,
  neuteredStatus: data.neuteredStatus || fallback.neuteredStatus,
  speciesInfo: data.speciesDetailDisplay?.length
    ? data.speciesDetailDisplay.map((item) => ({ label: item.labelKo, value: item.valueLabelKo }))
    : fallback.speciesInfo,
});

const fetchPetDetail = async (petId: string): Promise<PetDetailApiData> => {
  const accessToken = localStorage.getItem("a_id");
  if (accessToken) {
    api.defaults.headers.common.Authorization = accessToken;
  }

  const response = await api.post(
    "/gateway/api-proxy",
    {
      service: "common",
      endpoint: `api/me/pets/${petId}`,
      method: "GET",
      body: {},
    },
    { withCredentials: true },
  );

  return response.data?.data ?? {};
};

const PetLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { petId } = useParams();
  const routeState = location.state as { pet?: PetDetailState } | null;
  const pageTitle = location.pathname.endsWith("/edit") ? "정보 수정"
    : location.pathname.endsWith("/health") ? "건강"
      : null;
  const [pet, setPet] = useState<Required<PetDetailState>>(() => ({ ...defaultPet, ...routeState?.pet }));
  const previousPetIdRef = useRef<string | undefined>(petId);
  const displayName = localStorage.getItem("nickname") || "김아니";
  const profileImage = localStorage.getItem("profile_img") || defaultProfileImage;
  const userId = localStorage.getItem("id");
  const hasValidPetId = isUuid(petId);

  useEffect(() => {
    if (petId && !hasValidPetId) {
      navigate("/main", { replace: true });
    }
  }, [hasValidPetId, navigate, petId]);

  useEffect(() => {
    const isDifferentPet = previousPetIdRef.current !== petId;
    previousPetIdRef.current = petId;

    // Child routes do not retain location.state. Keep the fetched detail while
    // moving from the detail page to edit or health for the same pet.
    if (routeState?.pet) {
      setPet({ ...defaultPet, ...routeState.pet });
      return;
    }

    if (isDifferentPet) {
      setPet(defaultPet);
    }
  }, [petId, routeState?.pet]);

  useEffect(() => {
    if (!petId || !hasValidPetId) return;

    let isMounted = true;

    fetchPetDetail(petId)
      .then((data) => {
        if (isMounted) {
          setPet((current) => toPetDetailState(data, current));
        }
        if (!data.profileImageUrl) {
          api.post("/gateway/api-proxy", {
            service: "common", endpoint: `api/me/pets/${petId}/edit-form`, method: "GET", body: {},
          }, { withCredentials: true }).then((response) => {
            const url = response.data?.data?.profileImage?.url;
            if (isMounted && typeof url === "string" && url) {
              setPet((current) => ({ ...current, imageUrl: url }));
            }
          }).catch((error) => console.error("pet profile image fetch error:", error));
        }
      })
      .catch((error) => {
        console.error("pet detail fetch error:", error);
      });

    return () => {
      isMounted = false;
    };
  }, [hasValidPetId, petId]);

  if (petId && !hasValidPetId) {
    return null;
  }

  return (
    <main className="PetLayout">
      <header className="PetLayout_Header">
        <button type="button" className="PetLayout_Brand" onClick={() => navigate("/main")} aria-label="메인으로 이동">
          <img src={petBuddyLogo} alt="" />
          <span>Aniverse</span>
        </button>

        <nav className="PetLayout_Breadcrumb" aria-label="현재 위치">
          <button type="button" onClick={() => navigate("/main")}>우리 아이들</button>
          <FaChevronRight aria-hidden="true" />
          <strong>{pet.name}</strong>
          {pageTitle && <><FaChevronRight aria-hidden="true" /><b>{pageTitle}</b></>}
        </nav>

        <div className="PetLayout_Actions" aria-label="상단 메뉴">
          <button type="button" aria-label="알림">
            <FaBell aria-hidden="true" />
          </button>
          <button
            type="button"
            className="PetLayout_ProfileButton"
            onClick={() => userId && navigate(`/main/${userId}`)}
            aria-label="내 프로필"
          >
            <img src={profileImage} alt="" />
            <strong>{displayName}</strong>
            <FaChevronDown aria-hidden="true" />
          </button>
        </div>
      </header>

      <Outlet context={{ pet }} />
    </main>
  );
};

export default PetLayout;
