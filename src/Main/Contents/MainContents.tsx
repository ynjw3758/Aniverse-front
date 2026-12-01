import { Fragment, useContext, useEffect, useState } from "react";
import React from "react";
import "./MainContents.scss";
import UserUpload from "../../Upload/UserUpload";
import Contents from "./Contents";
import UploadComplate from "../../Layout/UploadComplete";
import WebSocketAlarmContext from "../../Context/WebSocketAlarmContext";
import NotificationMain from "../../Notification/ChatNotificationMain";
import loadingimg from "../../assets/images/login_loading.png";
import Nodata from "../../assets/images/no_data.png";

type MainContentsProps = {
  img: string;
  nickname: string;
  content: unknown[];
  openmodal: boolean | null | undefined;
  onload: () => void;
  onclose: () => void;
  onDisActive: (data: object) => void;
  summaryMode?: boolean;
  onSummaryAction?: () => void;
};

type ReceiveChat = {
  SendId: string;
  SendProfile: string;
  SendNickname: string;
  SendMsg: string;
  SendTime: string;
  ChatId: string;
  MessageId: string;
  RoomName: string;
};

const emptyChat: ReceiveChat = {
  SendId: "",
  SendProfile: "",
  SendNickname: "",
  SendMsg: "",
  SendTime: "",
  ChatId: "",
  MessageId: "",
  RoomName: "",
};

const MainContentsx = (props: MainContentsProps) => {
  const [modal, setModal] = useState<boolean | null | undefined>(false);
  const [complete, setComplete] = useState(false);
  const [isData, setIsData] = useState(false);
  const [isProfileView, setIsProfileView] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAlarm, setIsAlarm] = useState(false);
  const [alchatReceive, setAlchatReceive] = useState<ReceiveChat>(emptyChat);

  const chatReceiveAlarm = useContext(WebSocketAlarmContext);

  useEffect(() => {
    if (!chatReceiveAlarm.chatReceive.SendMsg) return;

    setAlchatReceive(chatReceiveAlarm.chatReceive);
    setIsAlarm(true);

    const timer = window.setTimeout(() => {
      setIsAlarm(false);
    }, 7000);

    return () => window.clearTimeout(timer);
  }, [chatReceiveAlarm.chatReceive]);

  useEffect(() => {
    setModal(props.openmodal);
  }, [props.openmodal]);

  useEffect(() => {
    const hasContent = props.content.length > 0;

    setIsData(hasContent);
    setIsLoading(false);
    props.onload();
  }, [props.content]);

  const uploadClose = () => {
    props.onclose();
  };

  const completeHandler = () => {
    props.onclose();
    setComplete(true);
  };

  const closeHandler = () => {
    props.onclose();
    setComplete(false);
  };

  const disActive = (data: object) => {
    props.onDisActive(data);
    setIsProfileView(true);
    setIsData(true);
    setIsLoading(false);
  };

  const show = (data: object) => {
    props.onDisActive(data);
  };

  return (
    <Fragment>
      {isAlarm && <NotificationMain ChatReceive={alchatReceive} />}

      {isLoading && (
        <div className="login_loading">
          <img src={loadingimg} alt="" />
          <p>피드를 불러오는 중입니다</p>
        </div>
      )}

      {!isLoading && isData && !isProfileView && (
        <div className="Main_Contents">
          <Contents
            contents={props.content}
            disActive={disActive}
            Img={props.img}
            Nickname={props.nickname}
            summaryMode={props.summaryMode}
            onSummaryAction={props.onSummaryAction}
          />
        </div>
      )}

      {!isLoading && isData && isProfileView && (
        <div className="Main_Contents">
          <Contents
            contents={props.content}
            disActive={show}
            Img={props.img}
            Nickname={props.nickname}
            summaryMode={props.summaryMode}
            onSummaryAction={props.onSummaryAction}
          />
        </div>
      )}

      {!isLoading && !isData && (
        <div className="upload_story">
          <img src={Nodata} alt="" />
          <p>아직 표시할 게시물이 없어요. 첫 이야기를 올려보세요.</p>
        </div>
      )}

      {modal && <UserUpload img={props.img} nickname={props.nickname} onClose={uploadClose} onComplete={completeHandler} />}
      {complete && <UploadComplate onClose={closeHandler} />}
    </Fragment>
  );
};

export default React.memo(MainContentsx);
