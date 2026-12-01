import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaPaw } from "react-icons/fa6";
import "./LandingPage.scss";
import PetBuddyLogo from "../assets/images/petbuddy_logo.svg";
import HeroAnimalsImg from "../assets/images/petbuddy_landing_collage.png";
import LandingFeatureSection from "./LandingFeatureSection";
import LandingCommunitySection from "./LandingCommunitySection";
import LandingEventSection from "./LandingEventSection";
import LandingGuideSection from "./LandingGuideSection";
import LandingSharedFooter from "./LandingSharedFooter";
import { serviceCategories } from "./landingData";
import { api } from "../API/Api";
import user_info from "../Context/Userdata";
import baseprofile from "../assets/images/baseimg.png";

type LandingTab = "service" | "feature" | "community" | "event" | "guide";

const navItems: Array<{ key: LandingTab; label: string }> = [
  { key: "service", label: "서비스 소개" },
  { key: "feature", label: "주요 기능" },
  { key: "community", label: "커뮤니티" },
  { key: "event", label: "이벤트" },
  { key: "guide", label: "가이드" },
];

const LandingPage: React.FC = () => {
  const [login, setLogin] = useState(false);
  const [activeTab, setActiveTab] = useState<LandingTab>("service");
  const navigate = useNavigate();
  const loginInfo = useContext(user_info);

  useEffect(() => {
    const checkSession = async () => {
      const userId = localStorage.getItem("id");
      if (!userId) {
        setLogin(false);
        return;
      }

      try {
        const response = await api.post(
          "/gateway/api-proxy",
          {
            service: "common",
            endpoint: "main/refresh-main",
            method: "GET",
            body: { id: userId },
          },
          { withCredentials: true },
        );

        const isLoggedIn = response.status === 200 || response.status === 201;
        setLogin(isLoggedIn);

        if (isLoggedIn) {
          const data = response.data.data;
          const nextProfile = data.profile_img && data.profile_img !== "null" ? data.profile_img : baseprofile;
          const nextNickname = data.nickname || "";

          loginInfo.addid(data.id || userId);
          loginInfo.addprofile(nextProfile);
          loginInfo.addeNickName(nextNickname);
          localStorage.setItem("id", data.id || userId);
          localStorage.setItem("profile_img", nextProfile);
          localStorage.setItem("nickname", nextNickname);
        }
      } catch {
        setLogin(false);
      }
    };

    checkSession();
  }, []);

  const sign = () => navigate("/sign");
  const goLogin = () => navigate("/login");
  const goMain = () => navigate("/main");
  const startHandler = () => {
    if (login) {
      goMain();
      return;
    }

    navigate("/");
  };
  const browseCommunity = () => {
    if (login || localStorage.getItem("id")) {
      navigate("/main");
      return;
    }

    navigate("/explore");
  };

  const primaryAction = login ? goMain : sign;

  const renderTabContent = () => {
    if (activeTab === "feature") return <LandingFeatureSection onPrimaryAction={primaryAction} />;
    if (activeTab === "community") return <LandingCommunitySection onBrowseAction={browseCommunity} />;
    if (activeTab === "event") return <LandingEventSection onPrimaryAction={primaryAction} />;
    if (activeTab === "guide") return <LandingGuideSection />;

    return (
      <section className="PetLanding_ServiceSection">
        <div className="PetLanding_Hero">
          <div className="PetLanding_HeroCopy">
            <p className="PetLanding_Eyebrow">All animals, one community</p>
            <h1>
              모든 반려동물과
              <br />
              보호자가 함께하는
              <br />
              <strong>Aniverse</strong>
            </h1>
            <p className="PetLanding_Lead">
              강아지, 고양이부터 파충류, 조류, 양서류, 곤충까지
              <br />
              모든 반려동물 보호자들이 정보를 나누고 소통하는 공간입니다.
            </p>

            <div className="PetLanding_Ctas">
              <button type="button" className="primary" onClick={primaryAction}>
                지금 시작하기
              </button>
              <button type="button" className="secondary" onClick={browseCommunity}>
                둘러보기
              </button>
            </div>

            <div className="PetLanding_Stats">
              <div>
                <strong>20,000+</strong>
                <span>활발한 보호자</span>
              </div>
              <div>
                <strong>15,000+</strong>
                <span>다양한 반려동물</span>
              </div>
              <div>
                <strong>50,000+</strong>
                <span>정보와 게시글</span>
              </div>
              <div>
                <strong>매일 업데이트</strong>
                <span>이벤트와 소식</span>
              </div>
            </div>
          </div>

          <div className="PetLanding_HeroVisual">
            <img
              className="PetLanding_HeroAnimals"
              src={HeroAnimalsImg}
              alt="다양한 반려동물이 함께 있는 Aniverse 소개 이미지"
            />
            <span className="PetLanding_Bubble heart">♥</span>
            <span className="PetLanding_Bubble paw" aria-hidden="true">
              <FaPaw />
            </span>
          </div>
        </div>

        <section className="PetLanding_Categories">
          <h2>다양한 반려동물 친구들을 만나보세요</h2>
          <div className="PetLanding_CategoryGrid">
            {serviceCategories.map((item) => (
              <article key={item.title} className="PetLanding_Category">
                <div className="PetLanding_CategoryThumb">
                  <img src={item.image} alt={item.title} />
                </div>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    );
  };

  return (
    <main className="PetLanding">
      <header className="PetLanding_Header">
        <div className="PetLanding_HeaderInner">
          <button type="button" className="PetLanding_Brand" onClick={startHandler}>
            <img src={PetBuddyLogo} alt="Aniverse" />
            <span>Aniverse</span>
          </button>

          <nav className="PetLanding_Nav" aria-label="랜딩 메뉴">
            {navItems.map((item) => (
              <button
                key={item.key}
                className={activeTab === item.key ? "PetLanding_NavButton isActive" : "PetLanding_NavButton"}
                type="button"
                onClick={() => setActiveTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="PetLanding_Auth">
            {!login ? (
              <>
                <button type="button" className="ghost" onClick={goLogin}>
                  로그인
                </button>
                <button type="button" className="solid" onClick={sign}>
                  회원가입
                </button>
              </>
            ) : (
              <button type="button" className="solid" onClick={goMain}>
                메인으로
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="PetLanding_Content">
        {renderTabContent()}
        <LandingSharedFooter loggedIn={login} onPrimaryAction={primaryAction} onLogin={goLogin} />
      </div>
    </main>
  );
};

export default LandingPage;
