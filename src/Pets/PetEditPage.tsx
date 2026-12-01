import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaCamera,
  FaCircleInfo,
  FaImage,
  FaTrashCan,
} from "react-icons/fa6";
import { api } from "../API/Api";
import "./PetEditPage.scss";

type InputType = "text" | "textarea" | "number" | "select" | "segmented" | "compound";

type Option = { value: string; labelKo: string };
type CompoundValue = Record<string, string | number | null>;
type CompoundFieldConfig = {
  key: string;
  labelKo: string;
  inputType: "text" | "number" | "select";
  unit?: string | null;
  placeholderKo?: string | null;
  required?: boolean;
  options?: Option[];
};

type SpeciesAttribute = {
  key: string;
  labelKo: string;
  inputType: InputType;
  required: boolean;
  sortOrder: number;
  unit: string | null;
  placeholderKo: string | null;
  value: string | number | CompoundValue | null;
  options: Option[];
  fieldConfig?: { fields: CompoundFieldConfig[] };
};

type Category = { id: number; code: string; nameKo: string; sortOrder?: number };
type Breed = { breedId: number; nameKo: string; nameEn?: string | null };

type EditFormData = {
  petId: string;
  profileImage: { url: string | null; canDelete: boolean };
  basicInfo: {
    name: string;
    category: Category;
    breed: { breedId: number | null; nameKo: string | null; isCustom: boolean; customBreedName: string | null };
    gender: { value: string; labelKo: string };
    birthDate: string | null;
    estimatedAge: number | null;
    weight: number | null;
    neuteredStatus: { value: string; labelKo: string };
    careStartDate: string | null;
    description: string | null;
  };
  speciesInfo: { categoryCode: string; titleKo: string; attributes: SpeciesAttribute[] };
};

type BasicForm = {
  name: string;
  categoryId: number | null;
  categoryCode: string;
  breedId: number | null;
  customBreedName: string;
  isCustomBreed: boolean;
  gender: string;
  birthDate: string;
  estimatedAge: string;
  weight: string;
  neuteredStatus: string;
  careStartDate: string;
  description: string;
};

const requestGateway = async <T,>(endpoint: string): Promise<T> => {
  const accessToken = localStorage.getItem("a_id");
  if (accessToken) api.defaults.headers.common.Authorization = accessToken;

  const response = await api.post(
    "/gateway/api-proxy",
    { service: "common", endpoint, method: "GET", body: {} },
    { withCredentials: true },
  );
  return response.data?.data;
};

const fetchEditForm = (petId: string) => requestGateway<EditFormData>(`api/me/pets/${petId}/edit-form`);
const fetchCategories = () => requestGateway<Category[]>("api/pet-categories");
const fetchBreeds = (categoryCode: string) => requestGateway<Breed[]>(`api/pet-categories/${categoryCode}/breeds`);
const fetchAttributes = (categoryCode: string) => requestGateway<SpeciesAttribute[]>(`api/pet-categories/${categoryCode}/profile-attributes`);

const toBasicForm = (data: EditFormData): BasicForm => ({
  name: data.basicInfo.name || "",
  categoryId: data.basicInfo.category?.id ?? null,
  categoryCode: data.basicInfo.category?.code || "",
  breedId: data.basicInfo.breed?.breedId ?? null,
  customBreedName: data.basicInfo.breed?.customBreedName || "",
  isCustomBreed: data.basicInfo.breed?.isCustom || false,
  gender: data.basicInfo.gender?.value || "UNKNOWN",
  birthDate: data.basicInfo.birthDate || "",
  estimatedAge: data.basicInfo.estimatedAge === null || data.basicInfo.estimatedAge === undefined ? "" : String(data.basicInfo.estimatedAge),
  weight: data.basicInfo.weight === null || data.basicInfo.weight === undefined ? "" : String(data.basicInfo.weight),
  neuteredStatus: data.basicInfo.neuteredStatus?.value || "UNKNOWN",
  careStartDate: data.basicInfo.careStartDate || "",
  description: data.basicInfo.description || "",
});

const toSpeciesValues = (attributes: SpeciesAttribute[]) => Object.fromEntries(
  attributes.map((attribute) => [attribute.key, attribute.value ?? ""]),
) as Record<string, string | number | CompoundValue>;

const createFormSnapshot = (
  basic: BasicForm,
  attributes: SpeciesAttribute[],
  speciesValues: Record<string, string | number | CompoundValue>,
  profileImageUrl: string | null,
  removeProfileImage: boolean,
) => JSON.stringify({
  basic,
  profileImageUrl,
  removeProfileImage,
  speciesDetail: attributes.map((attribute) => ({
    key: attribute.key,
    value: speciesValues[attribute.key] ?? null,
  })),
});

const genderOptions: Option[] = [
  { value: "MALE", labelKo: "수컷" },
  { value: "FEMALE", labelKo: "암컷" },
  { value: "UNKNOWN", labelKo: "모름" },
];

const neuteredOptions: Option[] = [
  { value: "COMPLETED", labelKo: "완료" },
  { value: "NOT_COMPLETED", labelKo: "미완료" },
  { value: "UNKNOWN", labelKo: "모름" },
];

const normalizeInputType = (inputType: string): InputType => (
  ["text", "textarea", "number", "select", "segmented", "compound"].includes(inputType)
    ? inputType as InputType
    : "text"
);

const isUuid = (value?: string) => Boolean(
  value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
);

const PetEditPage = () => {
  const navigate = useNavigate();
  const { petId } = useParams();
  const [basic, setBasic] = useState<BasicForm | null>(null);
  const [attributes, setAttributes] = useState<SpeciesAttribute[]>([]);
  const [speciesTitle, setSpeciesTitle] = useState("맞춤 정보");
  const [speciesValues, setSpeciesValues] = useState<Record<string, string | number | CompoundValue>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [canDeleteImage, setCanDeleteImage] = useState(false);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isChangingCategory, setIsChangingCategory] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const profileImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!petId || !isUuid(petId)) {
      setIsLoading(false);
      setErrorMessage("올바르지 않은 반려동물 주소입니다.");
      return;
    }
    let active = true;
    setIsLoading(true);
    setErrorMessage("");

    Promise.all([fetchEditForm(petId), fetchCategories()])
      .then(async ([editForm, categoryItems]) => {
        const initialBreeds = await fetchBreeds(editForm.basicInfo.category.code);
        if (!active) return;
        const initialBasic = toBasicForm(editForm);
        const initialAttributes = (editForm.speciesInfo.attributes || []).sort((a, b) => a.sortOrder - b.sortOrder);
        const initialSpeciesValues = toSpeciesValues(initialAttributes);
        const initialProfileImageUrl = editForm.profileImage?.url || null;

        setBasic(initialBasic);
        setAttributes(initialAttributes);
        setSpeciesTitle(editForm.speciesInfo.titleKo || "맞춤 정보");
        setSpeciesValues(initialSpeciesValues);
        setCategories((categoryItems || []).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
        setBreeds(initialBreeds || []);
        setProfileImageUrl(initialProfileImageUrl);
        setProfileImageFile(null);
        setRemoveProfileImage(false);
        setCanDeleteImage(Boolean(editForm.profileImage?.canDelete));
        setInitialFormSnapshot(createFormSnapshot(
          initialBasic,
          initialAttributes,
          initialSpeciesValues,
          initialProfileImageUrl,
          false,
        ));
      })
      .catch((error) => {
        console.error("pet edit form fetch error:", error);
        if (active) setErrorMessage("수정 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [petId]);

  const selectedBreedName = useMemo(() => (
    breeds.find((breed) => breed.breedId === basic?.breedId)?.nameKo || ""
  ), [basic?.breedId, breeds]);

  const updateBasic = (key: keyof BasicForm, value: string | number | boolean | null) => {
    setBasic((current) => current ? { ...current, [key]: value } : current);
  };

  const handleCategoryChange = async (event: ChangeEvent<HTMLSelectElement>) => {
    const category = categories.find((item) => item.code === event.target.value);
    if (!category || !basic || category.code === basic.categoryCode) return;

    setIsChangingCategory(true);
    setErrorMessage("");
    setBasic((current) => current && {
      ...current,
      categoryId: category.id,
      categoryCode: category.code,
      breedId: null,
      customBreedName: "",
      isCustomBreed: false,
    });
    setBreeds([]);
    setAttributes([]);
    setSpeciesValues({});

    try {
      const [nextBreeds, nextAttributes] = await Promise.all([
        fetchBreeds(category.code),
        fetchAttributes(category.code),
      ]);
      setBreeds(nextBreeds || []);
      const sortedAttributes = (nextAttributes || []).sort((a, b) => a.sortOrder - b.sortOrder);
      setAttributes(sortedAttributes);
      setSpeciesValues(toSpeciesValues(sortedAttributes));
      setSpeciesTitle(`${category.nameKo} 맞춤 정보`);
    } catch (error) {
      console.error("pet category change error:", error);
      setErrorMessage("변경한 종류의 정보를 불러오지 못했습니다.");
    } finally {
      setIsChangingCategory(false);
    }
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setProfileImageFile(file);
    setProfileImageUrl(URL.createObjectURL(file));
    setRemoveProfileImage(false);
  };

  const updateSpeciesValue = (key: string, value: string | number | CompoundValue) => {
    setSpeciesValues((current) => ({ ...current, [key]: value }));
  };

  const updatePayload = useMemo(() => {
    if (!basic) return null;
    return {
      name: basic.name.trim(),
      categoryId: basic.categoryId,
      categoryCode: basic.categoryCode,
      breedId: basic.isCustomBreed ? null : basic.breedId,
      customBreedName: basic.isCustomBreed ? basic.customBreedName.trim() || null : null,
      gender: basic.gender,
      birthDate: basic.birthDate || null,
      estimatedAge: basic.estimatedAge === "" ? null : Number(basic.estimatedAge),
      weight: basic.weight === "" ? null : Number(basic.weight),
      neuteredStatus: basic.neuteredStatus,
      careStartDate: basic.careStartDate || null,
      description: basic.description.trim(),
      speciesDetail: attributes.map((attribute) => ({
        key: attribute.key,
        value: speciesValues[attribute.key] ?? null,
      })),
      removeProfileImage,
      profileImageFile,
    };
  }, [attributes, basic, profileImageFile, removeProfileImage, speciesValues]);

  const isDirty = useMemo(() => {
    if (!basic || !initialFormSnapshot) return false;
    if (profileImageFile) return true;

    return createFormSnapshot(
      basic,
      attributes,
      speciesValues,
      profileImageUrl,
      removeProfileImage,
    ) !== initialFormSnapshot;
  }, [attributes, basic, initialFormSnapshot, profileImageFile, profileImageUrl, removeProfileImage, speciesValues]);

  if (isLoading) {
    return <section className="PetEditPage"><div className="PetEditPage_Status">수정 정보를 불러오는 중입니다.</div></section>;
  }

  if (!basic || errorMessage) {
    return (
      <section className="PetEditPage">
        <div className="PetEditPage_Status PetEditPage_StatusError">
          <p>{errorMessage || "수정 정보를 찾을 수 없습니다."}</p>
          <button type="button" onClick={() => navigate(-1)}>이전 화면으로</button>
        </div>
      </section>
    );
  }

  return (
    <section className="PetEditPage">
      <div className="PetEditPage_Shell">
        <button type="button" className="PetEditPage_Back" onClick={() => navigate(-1)}>
          <FaArrowLeft aria-hidden="true" /> {basic.name}에게 돌아가기
        </button>
        <div className="PetEditPage_PageTitle">
          <h1>반려동물 정보 수정</h1>
          <p>{basic.name}의 등록 정보를 확인하고 수정할 수 있어요.</p>
        </div>

        <section className="PetEditPage_ImageCard">
          <div className="PetEditPage_ImageWrap">
            {profileImageUrl && !removeProfileImage ? <img src={profileImageUrl} alt={`${basic.name} 프로필`} /> : <FaImage aria-hidden="true" />}
            <span><FaCamera aria-hidden="true" /></span>
          </div>
          <div className="PetEditPage_ImageInfo">
            <h2>프로필 사진</h2>
            <p>반려동물의 대표 사진을 변경할 수 있어요.</p>
            <div>
              <button type="button" className="PetEditPage_OutlineButton" onClick={() => profileImageInputRef.current?.click()}>
                <FaCamera aria-hidden="true" /> 사진 변경
              </button>
              {canDeleteImage && (
                <button
                  type="button"
                  className="PetEditPage_SecondaryButton"
                  onClick={() => setRemoveProfileImage((current) => !current)}
                >
                  <FaTrashCan aria-hidden="true" /> {removeProfileImage ? "사진 삭제 취소" : "사진 삭제"}
                </button>
              )}
            </div>
            <small>JPG, PNG 파일을 업로드할 수 있어요. (최대 5MB)</small>
          </div>
        </section>
        <input ref={profileImageInputRef} className="PetEditPage_HiddenFileInput" type="file" accept="image/png,image/jpeg" onChange={handleImageChange} tabIndex={-1} aria-hidden="true" />

        <section className="PetEditPage_FormCard">
          <header><h2>기본 정보</h2><p>{basic.name}의 기본 프로필 정보를 수정해요.</p></header>
          <div className="PetEditPage_BasicGrid">
            <label><span>이름 <em>*</em></span><input value={basic.name} onChange={(event) => updateBasic("name", event.target.value)} /></label>
            <label><span>반려동물 종류 <em>*</em></span><select value={basic.categoryCode} onChange={handleCategoryChange}>{categories.map((category) => <option key={category.code} value={category.code}>{category.nameKo}</option>)}</select><small><FaCircleInfo aria-hidden="true" /> 종류를 변경하면 품종과 맞춤 정보가 초기화됩니다.</small></label>
            <label><span>품종 <em>*</em></span><select value={basic.isCustomBreed ? "__custom__" : basic.breedId ?? ""} onChange={(event) => { const custom = event.target.value === "__custom__"; updateBasic("isCustomBreed", custom); updateBasic("breedId", custom || !event.target.value ? null : Number(event.target.value)); if (!custom) updateBasic("customBreedName", ""); }}><option value="">품종을 선택해주세요</option>{breeds.map((breed) => <option key={breed.breedId} value={breed.breedId}>{breed.nameKo}{breed.nameEn ? ` · ${breed.nameEn}` : ""}</option>)}<option value="__custom__">직접 입력하기</option></select>{basic.isCustomBreed && <input className="PetEditPage_SubInput" placeholder="직접 품종을 입력해주세요" value={basic.customBreedName} onChange={(event) => updateBasic("customBreedName", event.target.value)} />}{!basic.isCustomBreed && selectedBreedName && <small>선택된 품종: {selectedBreedName}</small>}</label>
            <fieldset><legend>성별</legend><div className="PetEditPage_Segmented">{genderOptions.map((option) => <button type="button" className={basic.gender === option.value ? "active" : ""} onClick={() => updateBasic("gender", option.value)} key={option.value}>{option.labelKo}</button>)}</div></fieldset>
            <label><span>생일</span><input type="date" value={basic.birthDate} onChange={(event) => { updateBasic("birthDate", event.target.value); if (event.target.value) updateBasic("estimatedAge", ""); }} /></label>
            <label><span>추정 나이</span><div className="PetEditPage_UnitInput"><input type="number" min="0" placeholder="예: 2" value={basic.estimatedAge} onChange={(event) => { updateBasic("estimatedAge", event.target.value); if (event.target.value) updateBasic("birthDate", ""); }} /><b>살</b></div></label>
            <label><span>체중 <em>*</em></span><div className="PetEditPage_UnitInput"><input type="number" min="0" step="0.1" placeholder="예: 4.2" value={basic.weight} onChange={(event) => updateBasic("weight", event.target.value)} /><b>kg</b></div></label>
            <fieldset><legend>중성화 여부</legend><div className="PetEditPage_Segmented">{neuteredOptions.map((option) => <button type="button" className={basic.neuteredStatus === option.value ? "active" : ""} onClick={() => updateBasic("neuteredStatus", option.value)} key={option.value}>{option.labelKo}</button>)}</div></fieldset>
            <label><span>보호 시작일</span><input type="date" value={basic.careStartDate} onChange={(event) => updateBasic("careStartDate", event.target.value)} /></label>
            <label className="PetEditPage_Description"><span>자기소개</span><textarea maxLength={200} value={basic.description} onChange={(event) => updateBasic("description", event.target.value)} placeholder="아이의 성격, 특징, 보호자가 기억할 내용을 적어주세요" /><small>{basic.description.length} / 200</small></label>
          </div>
        </section>

        <section className="PetEditPage_FormCard">
          <header><h2>{speciesTitle}</h2><p>{basic.name}의 생활 특성과 관리 정보를 수정해요.</p></header>
          {isChangingCategory ? <p className="PetEditPage_InlineStatus">종별 맞춤 정보를 불러오는 중입니다.</p> : <div className="PetEditPage_SpeciesGrid">{attributes.map((attribute) => {
            const inputType = normalizeInputType(attribute.inputType);
            const value = speciesValues[attribute.key] ?? "";
            const label = <span>{attribute.labelKo}{attribute.required && <em> *</em>}</span>;
            if (inputType === "compound") {
              const compoundValue = value && typeof value === "object" ? value as CompoundValue : {};
              return <fieldset className="PetEditPage_SpeciesField PetEditPage_CompoundField" key={attribute.key}><legend>{attribute.labelKo}{attribute.required && <em> *</em>}</legend><div className="PetEditPage_CompoundInputs">{attribute.fieldConfig?.fields.map((child) => <label key={child.key}><span>{child.labelKo}{(child.required ?? attribute.required) && <em> *</em>}</span><div>{child.inputType === "select" ? <select value={String(compoundValue[child.key] ?? "")} onChange={(event) => updateSpeciesValue(attribute.key, { ...compoundValue, [child.key]: event.target.value })}><option value="">선택해주세요</option>{child.options?.map((option) => <option value={option.value} key={option.value}>{option.labelKo}</option>)}</select> : <input type={child.inputType === "number" ? "number" : "text"} min={child.inputType === "number" ? "0" : undefined} placeholder={child.placeholderKo || undefined} value={String(compoundValue[child.key] ?? "")} onChange={(event) => updateSpeciesValue(attribute.key, { ...compoundValue, [child.key]: child.inputType === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value })} />}{child.unit && <b>{child.unit}</b>}</div></label>)}</div></fieldset>;
            }
            if (inputType === "textarea") return <label className="PetEditPage_SpeciesField PetEditPage_SpeciesFieldFull" key={attribute.key}>{label}<textarea placeholder={attribute.placeholderKo || undefined} value={String(value)} onChange={(event) => updateSpeciesValue(attribute.key, event.target.value)} /></label>;
            if (inputType === "segmented") return <fieldset className="PetEditPage_SpeciesField" key={attribute.key}><legend>{attribute.labelKo}{attribute.required && <em> *</em>}</legend><div className="PetEditPage_Segmented">{attribute.options.map((option) => <button type="button" className={String(value) === option.value ? "active" : ""} onClick={() => updateSpeciesValue(attribute.key, option.value)} key={option.value}>{option.labelKo}</button>)}</div></fieldset>;
            if (inputType === "select") return <label className="PetEditPage_SpeciesField" key={attribute.key}>{label}<select value={String(value)} onChange={(event) => updateSpeciesValue(attribute.key, event.target.value)}><option value="">선택해주세요</option>{attribute.options.map((option) => <option key={option.value} value={option.value}>{option.labelKo}</option>)}</select></label>;
            return <label className="PetEditPage_SpeciesField" key={attribute.key}>{label}<div className={attribute.unit ? "PetEditPage_UnitInput" : ""}><input type={inputType === "number" ? "number" : "text"} placeholder={attribute.placeholderKo || undefined} value={String(value)} onChange={(event) => updateSpeciesValue(attribute.key, inputType === "number" ? Number(event.target.value) : event.target.value)} />{attribute.unit && <b>{attribute.unit}</b>}</div></label>;
          })}</div>}
        </section>

        <footer className="PetEditPage_Actions">
          <button type="button" className="PetEditPage_Cancel" onClick={() => navigate(-1)}>취소</button>
          <div><button type="button" className="PetEditPage_Save" disabled={!isDirty} onClick={() => console.info("pet update payload", updatePayload)}>변경사항 저장</button></div>
        </footer>
      </div>
    </section>
  );
};

export default PetEditPage;
