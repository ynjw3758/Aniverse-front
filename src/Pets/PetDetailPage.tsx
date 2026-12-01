import { useNavigate, useOutletContext } from "react-router-dom";
import {
  FaArrowRight,
  FaBookOpen,
  FaBowlFood,
  FaCalendarDays,
  FaCamera,
  FaDna,
  FaHeartPulse,
  FaPaw,
  FaPen,
  FaShieldHeart,
  FaVenusMars,
} from "react-icons/fa6";
import { PetLayoutContext } from "./PetLayout";
import "./PetDetailPage.scss";

const managementItems = [
  { title: "건강", description: "건강 정보를 확인하고 관리해요.", icon: FaHeartPulse, path: "health" },
  { title: "생활", description: "식사와 생활 습관을 관리해요.", icon: FaBowlFood },
  { title: "기록", description: "망돌이의 활동과 변화를 기록해요.", icon: FaBookOpen },
  { title: "앨범", description: "사진과 영상을 모아봐요.", icon: FaCamera },
];

const getValue = (value?: string, fallback = "미입력") => value?.trim() || fallback;

const PetDetailPage = () => {
  const navigate = useNavigate();
  const { pet } = useOutletContext<PetLayoutContext>();
  const basicInfo: Array<{ label: string; value: string; icon: typeof FaCalendarDays }> = [
    { label: "생일", value: getValue(pet.birthOrAge), icon: FaCalendarDays },
    { label: "보호 시작일", value: getValue(pet.careStartDate), icon: FaShieldHeart },
    { label: "중성화", value: getValue(pet.neuteredStatus), icon: FaDna },
  ];
  const speciesTitle = `${getValue(pet.categoryName, "반려동물")} 맞춤 정보`;

  return (
    <section className="PetDetailPage">
      <div className="PetDetailPage_Shell">
        <article className="PetDetailPage_ProfileCard">
          <img className="PetDetailPage_ProfileImage" src={pet.imageUrl} alt={`${pet.name} 프로필`} />
          <div className="PetDetailPage_ProfileContent">
            <div className="PetDetailPage_ProfileHeading">
              <div>
                <span>반려동물 프로필</span>
                <h1>{pet.name}</h1>
              </div>
              <button type="button" className="PetDetailPage_EditButton" onClick={() => navigate("edit")}>
                <FaPen aria-hidden="true" />
                정보 수정
              </button>
            </div>
            <p className="PetDetailPage_ProfileMeta">
              <FaPaw aria-hidden="true" />
              {getValue(pet.categoryName)} · {getValue(pet.breedName)}
              <i aria-hidden="true" />
              <FaVenusMars aria-hidden="true" />
              {getValue(pet.gender)}
              <i aria-hidden="true" />
              {getValue(pet.weight)}
            </p>
            <p className="PetDetailPage_Description">{getValue(pet.description)}</p>
          </div>
        </article>

        <div className="PetDetailPage_InfoGrid">
          <section className="PetDetailPage_InfoCard">
            <div className="PetDetailPage_SectionHeading">
              <div>
                <span>등록한 기본 정보</span>
                <h2>기본 정보</h2>
              </div>
            </div>
            <dl className="PetDetailPage_BasicList">
              {basicInfo.map(({ label, value, icon: Icon }) => (
                <div key={label}>
                  <dt><span><Icon aria-hidden="true" /></span>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="PetDetailPage_InfoCard">
            <div className="PetDetailPage_SectionHeading">
              <div>
                <span>종별로 입력한 관리 정보</span>
                <h2>{speciesTitle}</h2>
              </div>
            </div>
            <dl className="PetDetailPage_SpeciesList">
              {pet.speciesInfo.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{getValue(item.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className="PetDetailPage_Management">
          <div className="PetDetailPage_ManagementHeading">
            <h2>관리</h2>
            <p>{pet.name}의 건강과 일상을 기록하고 관리해보세요.</p>
          </div>
          <div className="PetDetailPage_ManagementGrid">
            {managementItems.map(({ title, description, icon: Icon, path }) => (
              <button type="button" className="PetDetailPage_ManagementCard" key={title} onClick={() => path && navigate(path)}>
                <span><Icon aria-hidden="true" /></span>
                <div>
                  <strong>{title}</strong>
                  <small>{description.replace("망돌이", pet.name)}</small>
                </div>
                <FaArrowRight aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
};

export default PetDetailPage;
