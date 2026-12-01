import { FaChevronRight } from "react-icons/fa6";
import birdImage from "../../assets/images/landing_generated/pet_thumb_bird.png";
import lizardImage from "../../assets/images/landing_generated/pet_thumb_bearded_dragon.png";
import hamsterImage from "../../assets/images/landing_generated/pet_thumb_hamster.png";

export type MainPet = {
  petId: string;
  name: string;
  profileImageUrl?: string | null;
  categoryName: string;
  breedName?: string | null;
  birthDate?: string | null;
  estimatedAge?: number | null;
};

type MainRightPanelProps = {
  onAction: () => void;
  onAddPet: () => void;
  onPetClick: (pet: MainPet) => void;
  pets: MainPet[];
};

const recommendations = [
  { title: "모든 동물을 위한 영양 가이드", category: "건강 정보", image: hamsterImage },
  { title: "파충류 사육 환경 완벽 가이드", category: "훈련 가이드", image: lizardImage },
  { title: "조류의 언어와 행동 이해하기", category: "케어 노하우", image: birdImage },
];

const getAgeLabel = (birthDate?: string | null, estimatedAge?: number | null) => {
  if (birthDate) {
    const date = new Date(`${birthDate.replace(/\./g, "-")}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      const today = new Date();
      let age = today.getFullYear() - date.getFullYear();
      if (today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())) age -= 1;
      return `만 ${Math.max(age, 0)}세`;
    }
  }

  return estimatedAge === null || estimatedAge === undefined ? "나이 미입력" : `추정 ${estimatedAge}살`;
};

const MainRightPanel = ({ onAction, onAddPet, onPetClick, pets }: MainRightPanelProps) => {
  return (
    <aside className="MainPage_rightPanel">
      <section className="MainPage_sideCard MainPage_myPets">
        <div className="MainPage_sideTitle">
          <h3>우리 아이들</h3>
          <button type="button" onClick={onAction}>
            전체보기
            <FaChevronRight aria-hidden="true" />
          </button>
        </div>
        <button type="button" className="MainPage_addPetInline" onClick={onAddPet}>
          + 반려동물 추가
        </button>
        <div className="MainPage_petList">
          {pets.length === 0 && <p className="MainPage_emptyPets">등록된 반려동물이 없어요.</p>}
          {pets.map((pet) => (
            <button type="button" key={pet.petId} onClick={() => onPetClick(pet)}>
              {pet.profileImageUrl ? <img src={pet.profileImageUrl} alt="" loading="lazy" decoding="async" /> : <span className="MainPage_petAvatar" aria-hidden="true">{pet.name.slice(0, 1)}</span>}
              <span>
                <strong>{pet.name}</strong>
                <small>{getAgeLabel(pet.birthDate, pet.estimatedAge)} · {pet.breedName || "품종 미입력"}</small>
              </span>
              <em>{pet.categoryName}</em>
              <FaChevronRight aria-hidden="true" />
            </button>
          ))}
        </div>
        {pets.length > 0 && <button type="button" className="MainPage_morePets" onClick={onAction}>+ 더 많은 아이 보기</button>}
      </section>

      <section className="MainPage_sideCard">
        <div className="MainPage_sideTitle">
          <h3>맞춤 추천 콘텐츠</h3>
          <button type="button" onClick={onAction}>
            더보기
            <FaChevronRight aria-hidden="true" />
          </button>
        </div>
        <div className="MainPage_recommendList">
          {recommendations.map((item) => (
            <button type="button" key={item.title} onClick={onAction}>
              <img src={item.image} alt="" />
              <span>
                <strong>{item.title}</strong>
                <small>{item.category}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
};

export default MainRightPanel;
