import axios from "axios";
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import "./MainPage.scss";
import user_info from "../Context/Userdata";
import LoginExp from "../LginExpiration/LoginExp";
import WebSocker_Provider from "../Context/WebSocker_Provider";
import WebSocketAlarm_Provider from "../Context/WebSocketAlarm_Provider";
import AlarmMain from "./Alarm/AlarmMain";
import MainContentsx from "./Contents/MainContents";
import MainCareBanner from "./components/MainCareBanner";
import MainCommunitySection from "./components/MainCommunitySection";
import MainEventsPanel from "./components/MainEventsPanel";
import MainHero from "./components/MainHero";
import MainQuickLinks from "./components/MainQuickLinks";
import MainRightPanel from "./components/MainRightPanel";
import { MainPet } from "./components/MainRightPanel";
import MainSidebar from "./components/MainSidebar";
import MainTopBar from "./components/MainTopBar";
import baseprofile from "../assets/images/baseimg.png";
import petBuddyLogo from "../assets/images/petbuddy_logo.svg";
import { api } from "../API/Api";

interface ResponseDataType {
  message: string;
  code: number;
  response: object;
  resultdata?: unknown;
}

type NotiKind = {
  Chat: ChatNoti[];
};

type ChatNoti = {
  ChatId: string;
  IsRead: boolean;
  MessageId: string;
  RoomName: string;
  UserId: string;
  message: string;
  nickname: string;
  profile: string;
  sendId: string;
  timestamp: string;
  type: string;
  Count: number;
};

const MainPage = () => {
  const [nickName, setNickName] = useState(() => localStorage.getItem("nickname") || "");
  const [profile, setProfile] = useState(() => localStorage.getItem("profile_img") || "");
  const [id, setId] = useState(() => localStorage.getItem("id") || "");
  const [content, setContent] = useState<string[]>([]);
  const [contentitem, setContentitem] = useState(true);
  const [isloading, setIsloading] = useState(false);
  const [isready, setIsready] = useState(true);
  const [againlogin] = useState(false);
  const [isAlarm, setIsAlarm] = useState(false);
  const [noti, setNoti] = useState<NotiKind>();
  const [modal, setModal] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [communityGuideOpen, setCommunityGuideOpen] = useState(false);
  const [pets, setPets] = useState<MainPet[]>([]);

  const navigate = useNavigate();
  const loginInfo = useContext(user_info);
  const loginInfoRef = useRef(loginInfo);
  const param = useParams();

  useEffect(() => {
    loginInfoRef.current = loginInfo;
  }, [loginInfo]);

  const displayName = nickName || "김아니";
  const profileImage = profile || baseprofile;
  const resolvedDisplayName = nickName || loginInfo.UserNickName || localStorage.getItem("nickname") || "사용자";
  const chatCount = noti?.Chat?.length || 0;
  const featuredContent = useMemo(() => {
    if (content.length <= 1) return content;

    const getScore = (item: unknown) => {
      if (!item || typeof item !== "object") return 0;

      const data = item as Record<string, unknown>;
      return Number(data.favorite || 0) + Number(data.comment_cnt || 0);
    };

    return [...content].sort((prev, next) => getScore(next) - getScore(prev)).slice(0, 1);
  }, [content]);

  const refreshMain = useCallback(() => {
    setIsloading(true);
    setIsready(false);

    const accessToken = localStorage.getItem("a_id") || "";
    const userId = localStorage.getItem("id") || "";

    if (!userId) {
      setIsloading(false);
      setIsready(true);
      navigate("/login");
      return;
    }

    api.defaults.headers.common.Authorization = accessToken;
    api
      .post(
        "/gateway/api-proxy",
        {
          service: "common",
          endpoint: "main/refresh-main",
          method: "GET",
          body: { id: userId },
        },
        {
          withCredentials: true,
        },
      )
      .then((response) => {
        if (response.status === 200 || response.status === 201) {
          const data = response.data.data;
          const nextProfile = data.profile_img === "null" ? baseprofile : data.profile_img;

          setNoti(data.Noti);
          setContent(data.content_info || []);
          setPets(data.pets || []);
          setNickName(data.nickname || "");
          setProfile(nextProfile);
          setId(data.id || "");
          setContentitem(true);
          localStorage.setItem("id", data.id || userId);
          localStorage.setItem("nickname", data.nickname || "");
          localStorage.setItem("profile_img", nextProfile);
          loginInfoRef.current.addid(data.id || userId);
          loginInfoRef.current.addprofile(nextProfile);
          loginInfoRef.current.addeNickName(data.nickname || "");
        }
      })
      .catch((error) => {
        if (axios.isAxiosError<ResponseDataType>(error)) {
          if (!error.response) {
            navigate("/error/Gateway");
            return;
          }

          if (error.response.status === 400) {
            navigate("/error/BadRequest");
          } else if (error.response.status === 415) {
            setIsloading(false);
          } else if (error.response.status === 500) {
            navigate("/error/se-error");
          } else if (error.response.status === 502) {
            navigate("/error/Gateway");
          }
        }
      })
      .finally(() => {
        setIsloading(false);
        setIsready(true);
      });
  }, [navigate]);

  useEffect(() => {
    if (param.userid) {
      setContentitem(false);
      return;
    }

    refreshMain();
  }, [param.userid, refreshMain]);

  const handleProfile = () => {
    const myId = localStorage.getItem("id") || id;
    if (myId) {
      navigate(`/main/${myId}`);
      setContentitem(false);
    }
  };

  const handleChat = () => {
    loginInfo.addeNickName(resolvedDisplayName);
    loginInfo.addprofile(profileImage);
    navigate(`/main/Chat/${id}`);
  };

  const handleAlarm = () => {
    setIsAlarm((prev) => !prev);
  };

  const handleUpload = () => {
    navigate("/pets/register");
  };

  const handlePetClick = (pet: MainPet) => {
    navigate(`/pets/${pet.petId}`, {
      state: {
        pet: {
          imageUrl: pet.profileImageUrl || undefined,
          name: pet.name,
          categoryName: pet.categoryName,
          breedName: pet.breedName || undefined,
        },
      },
    });
  };

  const handleModalClose = () => {
    setModal(false);
  };

  const handleContentDisActive = (data: any) => {
    setContentitem(data.isDisactive);
    navigate(`/main/${data.userid}`);
  };

  const handleDataLoaded = () => {
    setIsloading(false);
  };

  const handleCommunityActionGuide = () => {
    setCommunityGuideOpen(true);
  };

  const handleCommunityGuideClose = () => {
    setCommunityGuideOpen(false);
  };

  return (
    <WebSocketAlarm_Provider>
      <WebSocker_Provider>
        <main className="MainPage_back MainPage_platform">
          {againlogin && <LoginExp />}

          <MainTopBar
            logo={petBuddyLogo}
            profileImage={profileImage}
            displayName={resolvedDisplayName}
            searchKeyword={searchKeyword}
            chatCount={chatCount}
            onSearchChange={setSearchKeyword}
            onHome={refreshMain}
            onChat={handleChat}
            onAlarm={handleAlarm}
            onProfile={handleProfile}
          />

          <div className="MainPage_shell">
            <MainSidebar isReady={isready} onMenuClick={refreshMain} onSupportClick={refreshMain} />

            <section className="MainPage_content">
              <MainHero displayName={resolvedDisplayName} onHealthClick={refreshMain} />
              <MainQuickLinks onAction={refreshMain} />

              <div className="MainPage_centerGrid">
                <MainCommunitySection onMore={refreshMain}>
                  {contentitem && (
                    <MainContentsx
                      img={profileImage}
                      nickname={resolvedDisplayName}
                      content={featuredContent}
                      openmodal={modal}
                      onload={handleDataLoaded}
                      onclose={handleModalClose}
                      onDisActive={handleContentDisActive}
                      summaryMode
                      onSummaryAction={handleCommunityActionGuide}
                    />
                  )}
                  <Outlet />
                </MainCommunitySection>
                <MainEventsPanel onAction={refreshMain} />
              </div>

              <MainCareBanner onAction={refreshMain} />
            </section>

            <MainRightPanel onAction={refreshMain} onAddPet={handleUpload} onPetClick={handlePetClick} pets={pets} />
          </div>

          {isloading && <div className="MainPage_loading">로딩 중...</div>}
          {isAlarm && <AlarmMain AlarmData={noti} />}
          {communityGuideOpen && (
            <div className="MainPage_policyModalBackdrop" role="presentation" onClick={handleCommunityGuideClose}>
              <div
                className="MainPage_policyModal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="MainPagePolicyTitle"
                onClick={(event) => event.stopPropagation()}
              >
                <h2 id="MainPagePolicyTitle">커뮤니티 피드로 이동하시겠습니까?</h2>
                <p>
                  메인 화면의 대표 피드에서는 이미지 슬라이드만 사용할 수 있어요.
                  좋아요와 댓글은 커뮤니티 피드 페이지에서 이용해주세요.
                </p>
                <div>
                  <button type="button" className="ghost" onClick={handleCommunityGuideClose}>취소</button>
                  <button type="button" onClick={handleCommunityGuideClose}>확인</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </WebSocker_Provider>
    </WebSocketAlarm_Provider>
  );
};

export default MainPage;
