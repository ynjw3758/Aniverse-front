import { Fragment, useMemo } from "react";
import "./Contents.scss";
import ContentItem from "./ContentItem";
import baseprofile from "../../assets/images/baseimg.png";

type ContentRecord = Record<string, any>;

type ContentsProps = {
  Img: string;
  contents: unknown[];
  Nickname: string;
  disActive: (data: object) => void;
  summaryMode?: boolean;
  onSummaryAction?: () => void;
};

const Contents = (props: ContentsProps) => {
  const contents = useMemo(() => props.contents as ContentRecord[], [props.contents]);

  const disActive = (data: object) => {
    props.disActive(data);
  };

  return (
    <Fragment>
      <div className="MainContents_position">
        {contents.map((content, index) => {
          const contentId = String(content.content_id || `content-${index}`);
          const profile = content.profile === "N" || content.profile === "null" ? baseprofile : content.profile || baseprofile;

          return (
            <div className="MainContents_total_content" id={contentId} key={contentId}>
              <ContentItem
                nickname={content.nickname || "사용자"}
                profile={profile}
                files={content.file_info || []}
                heart={Number(content.favorite || 0)}
                UserId={content.user || ""}
                Like={content.like || "N"}
                Commnets={content.Content_Comment || ""}
                index={index}
                Commnet_cnt={Number(content.comment_cnt || 0)}
                Local={content.local_content || ""}
                Ct_date={content.CreateDate || ""}
                conntetid={contentId}
                ondeactivate={disActive}
                MyImg={props.Img}
                MyNick={props.Nickname}
                summaryMode={props.summaryMode}
                onSummaryAction={props.onSummaryAction}
              />
            </div>
          );
        })}
      </div>
    </Fragment>
  );
};

export default Contents;
