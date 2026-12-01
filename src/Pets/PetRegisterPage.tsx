import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaCalendarDays,
  FaCamera,
  FaCheck,
  FaChevronLeft,
  FaHouse,
  FaPaw,
  FaXmark,
} from "react-icons/fa6";
import { api } from "../API/Api";
import "./PetRegisterPage.scss";
import DogImg from "../assets/images/pet_register_species/species_dog.png";
import CatImg from "../assets/images/pet_register_species/species_cat.png";
import BirdImg from "../assets/images/pet_register_species/species_bird.png";
import ReptileImg from "../assets/images/pet_register_species/species_reptile.png";
import FishImg from "../assets/images/pet_register_species/species_fish.png";
import SmallAnimalImg from "../assets/images/pet_register_species/species_small_animal.png";
import InsectImg from "../assets/images/pet_register_species/species_insect.png";
import EtcImg from "../assets/images/pet_register_species/species_etc.png";

type FieldType = "text" | "textarea" | "select" | "segmented" | "date" | "number" | "compound" | "breed";
type SpeciesKey = "dog" | "cat" | "bird" | "reptile" | "fish" | "smallAnimal" | "insect" | "etc";
type CompoundValue = Record<string, string | number | null>;
type FormValue = string | number | CompoundValue | null;
type FieldOption = string | { value: string; labelKo: string };
type CompoundFieldConfig = {
  key: string;
  labelKo: string;
  inputType: "text" | "number" | "select";
  unit?: string | null;
  placeholderKo?: string | null;
  required?: boolean;
  options?: Array<{ value: string; labelKo: string }>;
};

type FieldConfig = {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: FieldOption[];
  required?: boolean;
  unit?: string;
  fieldConfig?: { fields: CompoundFieldConfig[] };
};

type FormState = Record<string, FormValue>;

type BreedInfo = {
  breed_id?: number;
  breedId?: number;
  category_id?: number;
  categoryId?: number;
  name_ko?: string;
  nameKo?: string;
  name_en?: string;
  nameEn?: string;
  is_popular?: boolean;
  popularity_score?: number;
};

type ResponseDataType = {
  message: string;
  code: number;
  errorcode: string;
  timestamp: string;
};

type ProfileAttribute = {
  attributeId: number;
  key: string;
  labelKo: string;
  inputType: string;
  unit?: string | null;
  required?: boolean;
  placeholderKo?: string | null;
  options?: Array<{ value: string; labelKo: string }>;
  fieldConfig?: { fields: CompoundFieldConfig[] };
};

const legacyDimensionFields: CompoundFieldConfig[] = [
  { key: "widthCm", labelKo: "가로", inputType: "number", unit: "cm", required: true },
  { key: "depthCm", labelKo: "세로", inputType: "number", unit: "cm", required: true },
  { key: "heightCm", labelKo: "높이", inputType: "number", unit: "cm", required: true },
];

const normalizeProfileAttribute = (attribute: ProfileAttribute): ProfileAttribute => {
  const isLegacyDimensionField = ["enclosureSize", "aquariumSize", "cageSize", "terrariumSize"].includes(attribute.key)
    || /(사육장|수조|케이지)\s*크기/.test(attribute.labelKo);

  if (!attribute.fieldConfig && isLegacyDimensionField) {
    return {
      ...attribute,
      inputType: "compound",
      unit: null,
      placeholderKo: null,
      fieldConfig: { fields: legacyDimensionFields },
    };
  }

  return attribute;
};

const speciesOptions: Array<{ key: SpeciesKey; label: string; image: string; code: string; categoryId: number | null }> = [
  { key: "dog", label: "강아지", image: DogImg, code: "dog", categoryId: 1 },
  { key: "cat", label: "고양이", image: CatImg, code: "cat", categoryId: 2 },
  { key: "bird", label: "조류", image: BirdImg, code: "bird", categoryId: 3 },
  { key: "reptile", label: "파충류", image: ReptileImg, code: "reptile", categoryId: 6 },
  { key: "fish", label: "어류", image: FishImg, code: "fish", categoryId: 4 },
  { key: "smallAnimal", label: "소동물", image: SmallAnimalImg, code: "rodent", categoryId: 5 },
  { key: "insect", label: "곤충", image: InsectImg, code: "arthropod", categoryId: 8 },
  { key: "etc", label: "기타", image: EtcImg, code: "etc", categoryId: null },
];

const commonFields: FieldConfig[] = [
  { name: "name", label: "이름", type: "text", placeholder: "이름을 입력해주세요", required: true },
  { name: "breed", label: "세부 종 / 품종", type: "breed", placeholder: "품종 또는 세부 종을 검색해주세요", required: true },
  { name: "gender", label: "성별", type: "segmented", options: ["수컷", "암컷", "미확인"], required: true },
  { name: "birthDate", label: "생일", type: "date" },
  { name: "estimatedAge", label: "추정 나이", type: "number", placeholder: "예: 2", unit: "살" },
  { name: "weight", label: "체중", type: "number", placeholder: "예: 4.2", unit: "kg" },
  { name: "intro", label: "소개", type: "textarea", placeholder: "아이의 성격, 특징, 보호자가 기억할 내용을 적어주세요" },
  { name: "neutered", label: "중성화 여부", type: "segmented", options: ["완료", "미완료", "해당 없음"] },
  { name: "careStartDate", label: "보호 시작일", type: "date" },
];

const initialFormState: FormState = {
  imageUrl: "",
  name: "",
  species: "dog",
  categoryId: 1,
  categoryCode: "dog",
  breed: "",
  breedId: null,
  customBreedName: null,
  gender: "",
  birthDate: "",
  estimatedAge: "",
  weight: "",
  intro: "",
  neutered: "",
  careStartDate: "",
};

const getBreedId = (breed: BreedInfo) => breed.breedId ?? breed.breed_id ?? null;
const getBreedNameKo = (breed: BreedInfo) => breed.nameKo ?? breed.name_ko ?? "";
const getBreedNameEn = (breed: BreedInfo) => breed.nameEn ?? breed.name_en ?? "";

const fetchBreedsByCategory = async (categoryCode: string): Promise<BreedInfo[]> => {
  const accessToken = localStorage.getItem("a_id");

  if (accessToken) {
    api.defaults.headers.common.Authorization = accessToken;
  }

  const response = await api.post(
    "/gateway/api-proxy",
    {
      service: "common",
      endpoint: `api/pet-categories/${categoryCode}/breeds`,
      method: "GET",
      body: {},
    },
    {
      withCredentials: true,
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data?.data ?? [];
};

const normalizeAttributeInputType = (inputType: string): FieldType => {
  switch (inputType.toLowerCase()) {
    case "textarea":
    case "select":
    case "segmented":
    case "date":
    case "number":
    case "text":
    case "compound":
      return inputType.toLowerCase() as FieldType;
    case "radio":
      return "segmented";
    default:
      return "text";
  }
};

const fetchProfileAttributes = async (categoryCode: string): Promise<ProfileAttribute[]> => {
  const accessToken = localStorage.getItem("a_id");

  if (accessToken) {
    api.defaults.headers.common.Authorization = accessToken;
  }

  const response = await api.post(
    "/gateway/api-proxy",
    {
      service: "common",
      endpoint: `api/pet-categories/${categoryCode}/profile-attributes`,
      method: "GET",
      body: {},
    },
    {
      withCredentials: true,
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data?.data ?? [];
};

const getDisplayValue = (value: FormValue, fallback = "미입력") => {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
};

const getAgeFromBirthDate = (birthDate: FormValue): number | null => {
  if (birthDate === null || birthDate === undefined || birthDate === "") return null;

  const normalizedDate = String(birthDate).replace(/\./g, "-");
  const date = new Date(`${normalizedDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const hasNotHadBirthday = today.getMonth() < date.getMonth()
    || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
  if (hasNotHadBirthday) age -= 1;

  return Math.max(age, 0);
};

const getProfileAgeLabel = (birthDate: FormValue, estimatedAge: FormValue, fallback = "나이 미입력") => {
  const calculatedAge = getAgeFromBirthDate(birthDate);
  if (calculatedAge !== null) return `만 ${calculatedAge}세`;

  if (estimatedAge !== null && estimatedAge !== undefined && estimatedAge !== "") {
    return `추정 ${estimatedAge}살`;
  }

  return fallback;
};

const getBirthOrAgeLabel = (birthDate: FormValue, estimatedAge: FormValue, fallback = "미입력") => {
  if (birthDate !== null && birthDate !== undefined && birthDate !== "") {
    const ageLabel = getProfileAgeLabel(birthDate, estimatedAge);
    return `${String(birthDate).replace(/-/g, ".")} (${ageLabel})`;
  }

  return getProfileAgeLabel(birthDate, estimatedAge, fallback);
};

const getWeightLabel = (weight: FormValue, fallback = "미입력") => {
  if (weight === null || weight === undefined || weight === "") return fallback;
  return `${weight}kg`;
};

const getOptionValue = (option: FieldOption) => typeof option === "string" ? option : option.value;
const getOptionLabel = (option: FieldOption) => typeof option === "string" ? option : option.labelKo;

const getFieldDisplayValue = (field: FieldConfig, value: FormValue) => {
  if (field.type === "compound" && value && typeof value === "object") {
    return field.fieldConfig?.fields
      .map((child) => {
        const childValue = value[child.key];
        if (childValue === null || childValue === undefined || childValue === "") return null;
        return `${child.labelKo} ${childValue}${child.unit || ""}`;
      })
      .filter(Boolean)
      .join(" · ") || "미입력";
  }

  const option = field.options?.find((item) => getOptionValue(item) === String(value ?? ""));
  return option ? getOptionLabel(option) : getDisplayValue(value);
};

const PetRegisterPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesKey>("dog");
  const [isSpeciesSelectionLocked, setIsSpeciesSelectionLocked] = useState(false);
  const [form, setForm] = useState<FormState>(initialFormState);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [isImagePreviewLoading, setIsImagePreviewLoading] = useState(false);
  const [imagePreviewError, setImagePreviewError] = useState("");
  const [breeds, setBreeds] = useState<BreedInfo[]>([]);
  const [breedSearch, setBreedSearch] = useState("");
  const [selectedBreedDisplay, setSelectedBreedDisplay] = useState("");
  const [isBreedDropdownOpen, setIsBreedDropdownOpen] = useState(false);
  const [isBreedLoading, setIsBreedLoading] = useState(false);
  const [breedError, setBreedError] = useState("");
  const [isCustomBreedMode, setIsCustomBreedMode] = useState(false);
  const [profileAttributes, setProfileAttributes] = useState<ProfileAttribute[]>([]);
  const [isProfileAttributesLoading, setIsProfileAttributesLoading] = useState(false);
  const [profileAttributesError, setProfileAttributesError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegisterComplete, setIsRegisterComplete] = useState(false);
  const [registeredPetId, setRegisteredPetId] = useState<string | null>(null);
  const [submitMessage, setSubmitMessage] = useState("");

  const selectedCategory = useMemo(
    () => speciesOptions.find((item) => item.key === selectedSpecies) || speciesOptions[0],
    [selectedSpecies],
  );

  const selectedSpeciesLabel = useMemo(
    () => speciesOptions.find((item) => item.key === selectedSpecies)?.label || "강아지",
    [selectedSpecies],
  );

  const profileAttributeFields = useMemo<FieldConfig[]>(() => (
    profileAttributes.map((attribute) => ({
      name: attribute.key,
      label: attribute.labelKo,
      type: normalizeAttributeInputType(attribute.inputType),
      placeholder: attribute.placeholderKo || undefined,
      options: attribute.options || [],
      required: attribute.required,
      unit: attribute.unit || undefined,
      fieldConfig: attribute.fieldConfig,
    }))
  ), [profileAttributes]);

  const updateField = (name: string, value: FormValue) => {
    setForm((prev) => {
      if (name === "birthDate" && value !== "") {
        return { ...prev, birthDate: value, estimatedAge: "" };
      }

      if (name === "estimatedAge" && value !== "") {
        return { ...prev, estimatedAge: value, birthDate: "" };
      }

      return { ...prev, [name]: value };
    });
  };

  const updateSpecies = (key: SpeciesKey) => {
    const nextCategory = speciesOptions.find((item) => item.key === key) || speciesOptions[0];
    setSelectedSpecies(key);
    setForm({
      ...initialFormState,
      species: key,
      categoryId: nextCategory.categoryId,
      categoryCode: nextCategory.code,
    });
    setProfileImageFile(null);
    setBreeds([]);
    setBreedSearch("");
    setSelectedBreedDisplay("");
    setBreedError("");
    setIsBreedDropdownOpen(false);
    setIsCustomBreedMode(false);
    setProfileAttributes([]);
    setProfileAttributesError("");
  };

  const toggleSpeciesSelection = (key: SpeciesKey) => {
    if (key === selectedSpecies) {
      setIsSpeciesSelectionLocked((prev) => !prev);
      return;
    }

    if (isSpeciesSelectionLocked) return;

    updateSpecies(key);
    setIsSpeciesSelectionLocked(true);
  };

  useEffect(() => {
    if (!selectedCategory?.code) return;

    let isMounted = true;
    setIsBreedLoading(true);
    setBreedError("");
    setBreeds([]);

    fetchBreedsByCategory(selectedCategory.code)
      .then((items) => {
        if (!isMounted) return;
        setBreeds(items);
      })
      .catch((error) => {
        if (!isMounted) return;
        setBreeds([]);

        if (axios.isAxiosError<ResponseDataType>(error)) {
          if (!error.response) {
            navigate("/error/Gateway");
            return;
          }

          if (error.response.status === 400) {
            navigate("/error/BadRequest");
            return;
          }

          if (error.response.status === 415) {
            setBreedError("지원하지 않는 형식입니다.");
            return;
          }

          if (error.response.status === 502) {
            navigate("/error/Gateway");
            return;
          }
        }

        setBreedError("품종 목록을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (isMounted) setIsBreedLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [navigate, selectedCategory?.code]);

  useEffect(() => {
    if (step !== 2) return;

    if (!selectedCategory.categoryId) {
      setProfileAttributes([]);
      setProfileAttributesError("선택한 종류의 맞춤 정보는 준비 중입니다.");
      setIsProfileAttributesLoading(false);
      return;
    }

    let isMounted = true;
    setIsProfileAttributesLoading(true);
    setProfileAttributesError("");
    setProfileAttributes([]);

    fetchProfileAttributes(selectedCategory.code)
      .then((items) => {
        if (!isMounted) return;
        setProfileAttributes(items.map(normalizeProfileAttribute));
      })
      .catch((error) => {
        if (!isMounted) return;
        setProfileAttributes([]);

        if (axios.isAxiosError<ResponseDataType>(error)) {
          if (!error.response || error.response.status === 502) {
            navigate("/error/Gateway");
            return;
          }

          if (error.response.status === 400) {
            navigate("/error/BadRequest");
            return;
          }

          if (error.response.status === 415) {
            setProfileAttributesError("지원하지 않는 요청 형식입니다.");
            return;
          }
        }

        setProfileAttributesError("맞춤 입력 항목을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (isMounted) setIsProfileAttributesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [navigate, selectedCategory.categoryId, selectedCategory.code, step]);

  const filteredBreeds = useMemo(() => {
    const keyword = breedSearch.trim().toLowerCase();
    if (!keyword || selectedBreedDisplay === breedSearch) return breeds;

    return breeds.filter((breed) => {
      const nameKo = getBreedNameKo(breed).toLowerCase();
      const nameEn = getBreedNameEn(breed).toLowerCase();
      return nameKo.includes(keyword) || nameEn.includes(keyword);
    });
  }, [breedSearch, breeds, selectedBreedDisplay]);

  const selectBreed = (breed: BreedInfo) => {
    const breedId = getBreedId(breed);
    const nameKo = getBreedNameKo(breed);
    const nameEn = getBreedNameEn(breed);
    const displayName = nameKo || nameEn;

    setSelectedBreedDisplay(displayName);
    setBreedSearch(displayName);
    setIsBreedDropdownOpen(false);
    setIsCustomBreedMode(false);
    setForm((prev) => ({
      ...prev,
      breed: displayName,
      breedId,
      customBreedName: null,
    }));
  };

  const selectCustomBreed = () => {
    setSelectedBreedDisplay("직접 입력하기");
    setBreedSearch("직접 입력하기");
    setIsBreedDropdownOpen(false);
    setIsCustomBreedMode(true);
    setForm((prev) => ({
      ...prev,
      breed: "",
      breedId: null,
      customBreedName: "",
    }));
  };

  const clearBreedSelection = () => {
    setBreedSearch("");
    setSelectedBreedDisplay("");
    setIsCustomBreedMode(false);
    setIsBreedDropdownOpen(false);
    setForm((prev) => ({
      ...prev,
      breed: "",
      breedId: null,
      customBreedName: null,
    }));
  };

  const submitPayload = useMemo(() => {
    const speciesDetail = profileAttributeFields.map((field) => ({
      key: field.name,
      value: form[field.name] ?? null,
    }));
    const estimatedAgeValue = String(form.estimatedAge ?? "").trim();
    const estimatedAge = /^\d+$/.test(estimatedAgeValue) ? Number(estimatedAgeValue) : null;

    return {
      name: String(form.name ?? ""),
      categoryId: selectedCategory.categoryId,
      categoryCode: selectedCategory.code,
      breedId: typeof form.breedId === "number" ? form.breedId : null,
      customBreedName: form.customBreedName ? String(form.customBreedName) : null,
      gender: String(form.gender ?? ""),
      birthDate: String(form.birthDate ?? ""),
      estimatedAge,
      neuteredStatus: String(form.neutered ?? ""),
      careStartDate: String(form.careStartDate ?? ""),
      weight: String(form.weight ?? ""),
      description: String(form.intro ?? ""),
      speciesDetail,
    };
  }, [form, profileAttributeFields, selectedCategory.categoryId, selectedCategory.code]);

  const handleRegisterTest = async () => {
    if (isSubmitting) return;

    if (!profileImageFile) {
      setSubmitMessage("대표 이미지를 선택해주세요.");
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      const accessToken = localStorage.getItem("a_id");
      if (accessToken) {
        api.defaults.headers.common.Authorization = accessToken;
      }

      const multipartData = new FormData();
      multipartData.append(
        "data",
        new Blob([JSON.stringify(submitPayload)], {
          type: "application/json",
        }),
      );
      multipartData.append("profileImage", profileImageFile);

      const response = await api.post(
        "/gateway/multipart-proxy",
        multipartData,
        {
          withCredentials: true,
          headers: {
            "Content-Type": "multipart/form-data",
            "X-Proxy-Service": "common",
            "X-Proxy-Endpoint": "api/pets/register",
            "X-Proxy-Method": "POST",
          },
        },
      );

      const petId = response.data?.data?.petId;
      if (!petId) {
        setSubmitMessage("등록 응답에 반려동물 식별자가 없습니다.");
        return;
      }

      console.log("pet register test response:", response.data);
      setSubmitMessage("");
      setRegisteredPetId(String(petId));
      setIsRegisterComplete(true);
    } catch (error) {
      console.error(
        "pet register test error:",
        axios.isAxiosError(error)
          ? {
              status: error.response?.status,
              response: error.response?.data,
              requestContentType: error.config?.headers?.["Content-Type"],
              error,
            }
          : error,
      );

      if (axios.isAxiosError<ResponseDataType>(error)) {
        if (!error.response || error.response.status === 502) {
          navigate("/error/Gateway");
          return;
        }

        if (error.response.status === 400) {
          navigate("/error/BadRequest");
          return;
        }

        if (error.response.status === 401 || error.response.status === 403) {
          setSubmitMessage("로그인 인증 또는 반려동물 등록 권한을 확인해주세요.");
          return;
        }

        if (error.response.status === 415) {
          setSubmitMessage("지원하지 않는 요청 형식입니다.");
          return;
        }
      }

      setSubmitMessage("테스트 등록 요청에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const breedName = getDisplayValue(form.breed || selectedBreedDisplay || form.customBreedName);

  const isStepOneComplete = useMemo(() => {
    const hasBreed = Boolean(String(form.breed ?? form.customBreedName ?? "").trim());
    return Boolean(profileImageFile && form.name?.toString().trim() && hasBreed && form.gender);
  }, [form.breed, form.customBreedName, form.gender, form.name, isImagePreviewLoading, profileImageFile]);

  const isStepTwoComplete = useMemo(() => {
    if (isProfileAttributesLoading || profileAttributesError) return false;

    return profileAttributeFields
      .filter((field) => field.required)
      .every((field) => {
        const value = form[field.name];
        if (field.type === "compound") {
          const compoundValue = value && typeof value === "object" ? value : {};
          return field.fieldConfig?.fields
            .filter((child) => child.required ?? true)
            .every((child) => String(compoundValue[child.key] ?? "").trim().length > 0) ?? false;
        }

        return String(value ?? "").trim().length > 0;
      });
  }, [form, isProfileAttributesLoading, profileAttributeFields, profileAttributesError]);

  const canProceed = step === 1
    ? isStepOneComplete
    : step === 2
      ? isStepTwoComplete
      : isStepOneComplete && isStepTwoComplete;

  const basicConfirmRows = useMemo(() => ([
    { label: "이름", value: getDisplayValue(form.name) },
    { label: "종", value: selectedSpeciesLabel },
    { label: "품종", value: breedName },
    { label: "성별", value: getDisplayValue(form.gender) },
    { label: "생일/나이", value: getBirthOrAgeLabel(form.birthDate, form.estimatedAge) },
    { label: "중성화 여부", value: getDisplayValue(form.neutered) },
    { label: "체중", value: getWeightLabel(form.weight) },
    { label: "소개", value: getDisplayValue(form.intro) },
  ]), [breedName, form.birthDate, form.estimatedAge, form.gender, form.intro, form.name, form.neutered, form.weight, selectedSpeciesLabel]);

  const speciesConfirmRows = useMemo(() => {
    return profileAttributeFields.map((field) => ({
      label: field.label,
      value: getFieldDisplayValue(field, form[field.name]),
    }));
  }, [form, profileAttributeFields]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImagePreviewError("이미지 파일만 선택할 수 있습니다.");
      return;
    }

    setImagePreviewError("");
    setIsImagePreviewLoading(true);
    setProfileImageFile(file);
    updateField("imageUrl", URL.createObjectURL(file));
  };

  const handleImagePreviewError = () => {
    setProfileImageFile(null);
    setIsImagePreviewLoading(false);
    setImagePreviewError("이미지를 표시하지 못했습니다. 다른 파일을 선택해주세요.");
    updateField("imageUrl", "");
  };

  const renderField = (field: FieldConfig) => {
    const value = String(form[field.name] ?? "");

    if (field.type === "compound") {
      const compoundValue = form[field.name] && typeof form[field.name] === "object" ? form[field.name] as CompoundValue : {};
      const childFields = field.fieldConfig?.fields || [];

      return (
        <fieldset className="PetRegisterPage_Field PetRegisterPage_CompoundField" key={field.name}>
          <legend>{field.label}{field.required && <em>*</em>}</legend>
          <div className="PetRegisterPage_CompoundInputs">
            {childFields.map((child) => (
              <label key={child.key}>
                <span>{child.labelKo}{(child.required ?? field.required) && <em>*</em>}</span>
                <div>
                  {child.inputType === "select" ? (
                    <select
                      value={String(compoundValue[child.key] ?? "")}
                      onChange={(event) => updateField(field.name, { ...compoundValue, [child.key]: event.target.value })}
                    >
                      <option value="">선택해주세요</option>
                      {child.options?.map((option) => <option value={option.value} key={option.value}>{option.labelKo}</option>)}
                    </select>
                  ) : (
                    <input
                      type={child.inputType === "number" ? "number" : "text"}
                      min={child.inputType === "number" ? "0" : undefined}
                      inputMode={child.inputType === "number" ? "decimal" : undefined}
                      placeholder={child.placeholderKo || (child.inputType === "number" ? "0" : undefined)}
                      value={String(compoundValue[child.key] ?? "")}
                      onChange={(event) => updateField(field.name, {
                        ...compoundValue,
                        [child.key]: child.inputType === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value,
                      })}
                    />
                  )}
                  {child.unit && <small>{child.unit}</small>}
                </div>
              </label>
            ))}
          </div>
          <p>항목별 정보를 입력해주세요.</p>
        </fieldset>
      );
    }

    if (field.type === "breed") {
      return (
        <div className="PetRegisterPage_Field PetRegisterPage_BreedField" key={field.name}>
          <span>{field.label}{field.required && <em>*</em>}</span>
          <div className="PetRegisterPage_BreedCombobox">
            <input
              type="text"
              value={breedSearch}
              placeholder="품종 또는 세부 종을 검색해주세요"
              autoComplete="off"
              onFocus={() => setIsBreedDropdownOpen(true)}
              onChange={(event) => {
                setBreedSearch(event.target.value);
                setSelectedBreedDisplay("");
                setIsBreedDropdownOpen(true);
                setIsCustomBreedMode(false);
                setForm((prev) => ({
                  ...prev,
                  breed: "",
                  breedId: null,
                  customBreedName: null,
                }));
              }}
            />
            {(form.breedId || form.customBreedName || selectedBreedDisplay) && (
              <button type="button" className="PetRegisterPage_BreedClear" onClick={clearBreedSelection} aria-label="선택 해제">
                <FaXmark aria-hidden="true" />
              </button>
            )}

            {isBreedDropdownOpen && (
              <div className="PetRegisterPage_BreedDropdown">
                {isBreedLoading && <p className="PetRegisterPage_BreedState">품종 목록을 불러오는 중입니다.</p>}
                {!isBreedLoading && breedError && <p className="PetRegisterPage_BreedState">{breedError}</p>}
                {!isBreedLoading && !breedError && filteredBreeds.length === 0 && (
                  <p className="PetRegisterPage_BreedState">검색 결과가 없습니다. 직접 입력하기를 선택해주세요.</p>
                )}
                {!isBreedLoading && !breedError && filteredBreeds.map((breed) => {
                  const breedId = getBreedId(breed);
                  const nameKo = getBreedNameKo(breed);
                  const nameEn = getBreedNameEn(breed);

                  return (
                    <button type="button" key={`${breedId}-${nameKo}`} onClick={() => selectBreed(breed)}>
                      <strong>{nameKo || nameEn}</strong>
                      {nameKo && nameEn && <small>{nameEn}</small>}
                    </button>
                  );
                })}
                <button type="button" className="PetRegisterPage_BreedCustomOption" onClick={selectCustomBreed}>
                  <strong>직접 입력하기</strong>
                  <small>목록에 없는 품종 또는 세부 종을 입력합니다.</small>
                </button>
              </div>
            )}
          </div>

          {isCustomBreedMode && (
            <input
              type="text"
              value={String(form.customBreedName ?? "")}
              placeholder="직접 입력할 품종명을 적어주세요"
              onChange={(event) => {
                const customBreedName = event.target.value;
                setForm((prev) => ({
                  ...prev,
                  breed: customBreedName,
                  breedId: null,
                  customBreedName,
                }));
              }}
            />
          )}
        </div>
      );
    }

    if (field.type === "textarea") {
      return (
        <label className="PetRegisterPage_Field" key={field.name}>
          <span>{field.label}{field.required && <em>*</em>}</span>
          <textarea value={value} placeholder={field.placeholder} onChange={(event) => updateField(field.name, event.target.value)} />
        </label>
      );
    }

    if (field.type === "select") {
      return (
        <label className="PetRegisterPage_Field" key={field.name}>
          <span>{field.label}{field.required && <em>*</em>}</span>
          <select value={value} onChange={(event) => updateField(field.name, event.target.value)}>
            <option value="">선택해주세요</option>
            {field.options?.map((option) => {
              const optionValue = getOptionValue(option);
              return <option key={optionValue} value={optionValue}>{getOptionLabel(option)}</option>;
            })}
          </select>
        </label>
      );
    }

    if (field.type === "segmented") {
      return (
        <div className="PetRegisterPage_Field" key={field.name}>
          <span>{field.label}{field.required && <em>*</em>}</span>
          <div className="PetRegisterPage_Segments">
            {field.options?.map((option) => (
              (() => {
                const optionValue = getOptionValue(option);
                return (
                  <button
                    type="button"
                    key={optionValue}
                    className={value === optionValue ? "PetRegisterPage_SegmentButton isSelected" : "PetRegisterPage_SegmentButton"}
                    onClick={() => updateField(field.name, optionValue)}
                  >
                    {getOptionLabel(option)}
                  </button>
                );
              })()
            ))}
          </div>
        </div>
      );
    }

    return (
      <label className="PetRegisterPage_Field" key={field.name}>
        <span>{field.label}{field.required && <em>*</em>}</span>
        <div
          className="PetRegisterPage_InputWithUnit"
          onClick={(event) => {
            if (field.type !== "date") return;
            const input = event.currentTarget.querySelector("input");
            input?.showPicker?.();
            input?.focus();
          }}
        >
          <input
            type={field.type === "date" ? "date" : field.type === "number" ? "number" : "text"}
            value={value}
            placeholder={field.placeholder}
            onChange={(event) => updateField(field.name, event.target.value)}
          />
          {field.unit && <small>{field.unit}</small>}
          {field.type === "date" && <FaCalendarDays aria-hidden="true" />}
        </div>
      </label>
    );
  };

  const nextStep = () => {
    if (!canProceed) return;
    setStep((prev) => Math.min(prev + 1, 3));
  };
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));

  const resetRegisterForm = () => {
    setStep(1);
    setSelectedSpecies("dog");
    setIsSpeciesSelectionLocked(false);
    setForm(initialFormState);
    setProfileImageFile(null);
    setIsImagePreviewLoading(false);
    setImagePreviewError("");
    setBreeds([]);
    setBreedSearch("");
    setSelectedBreedDisplay("");
    setIsBreedDropdownOpen(false);
    setBreedError("");
    setIsCustomBreedMode(false);
    setSubmitMessage("");
    setRegisteredPetId(null);
    setIsRegisterComplete(false);
  };

  const openPetManagement = () => {
    if (!registeredPetId) {
      setSubmitMessage("등록된 반려동물 정보를 찾을 수 없습니다.");
      return;
    }

    const speciesInfo = profileAttributeFields.map((field) => ({
      label: field.label.replace(" 여부", "").replace(" 상태", ""),
      value: getFieldDisplayValue(field, form[field.name]),
    }));

    navigate(`/pets/${registeredPetId}`, {
      state: {
        pet: {
          imageUrl: String(form.imageUrl || selectedCategory.image),
          name: getDisplayValue(form.name, "망돌이"),
          categoryName: selectedSpeciesLabel,
          breedName,
          gender: getDisplayValue(form.gender),
          weight: getWeightLabel(form.weight),
          description: getDisplayValue(form.intro, "호기심 많고 산책을 좋아해요."),
          birthOrAge: getBirthOrAgeLabel(form.birthDate, form.estimatedAge),
          careStartDate: getDisplayValue(form.careStartDate),
          neuteredStatus: getDisplayValue(form.neutered),
          speciesInfo,
        },
      },
    });
  };

  if (isRegisterComplete) {
    return (
      <main className="PetRegisterPage PetRegisterPage_Complete">
        <header className="PetRegisterPage_CompleteHeader">
          <button type="button" onClick={() => navigate("/main")}>
            <FaChevronLeft aria-hidden="true" />
            우리 아이들
          </button>
          <strong>
            <span><FaPaw aria-hidden="true" /></span>
            반려동물 등록
          </strong>
          <i aria-hidden="true" />
        </header>

        <section className="PetRegisterPage_CompleteShell">
          <div className="PetRegisterPage_CompleteBadge" aria-hidden="true">
            <FaCheck />
          </div>
          <span className="PetRegisterPage_CompleteEyebrow">등록 완료</span>
          <h1>{getDisplayValue(form.name, "반려동물")} 등록이 완료되었어요!</h1>
          <p>
            이제 {getDisplayValue(form.name, "아이")}의 건강과 생활,
            <br />
            다양한 기록을 한곳에서 관리할 수 있어요.
          </p>

          <article className="PetRegisterPage_CompletePetCard">
            <img src={String(form.imageUrl || selectedCategory.image)} alt="" />
            <div>
              <span>등록 완료</span>
              <strong>{getDisplayValue(form.name, "새 반려동물")}</strong>
              <p>
                <FaPaw aria-hidden="true" />
                {selectedSpeciesLabel} · {breedName}
              </p>
              <p>
                <FaCheck aria-hidden="true" />
                {getDisplayValue(form.gender, "성별 미입력")} · {getWeightLabel(form.weight, "체중 미입력")}
              </p>
            </div>
          </article>

          <button type="button" className="PetRegisterPage_CompletePrimary" onClick={openPetManagement}>
            {getDisplayValue(form.name, "반려동물")} 관리 시작하기
            <FaArrowRight aria-hidden="true" />
          </button>
          <small className="PetRegisterPage_CompleteHelp">건강, 생활, 기록과 추억을 관리해보세요.</small>

          <div className="PetRegisterPage_CompleteLinks">
            <button type="button" onClick={() => navigate("/main")}>
              <span><FaHouse aria-hidden="true" /></span>
              <div>
                <strong>우리 아이들 보기</strong>
                <small>등록된 반려동물을 한곳에서 확인해요.</small>
              </div>
              <FaArrowRight aria-hidden="true" />
            </button>
            <button type="button" onClick={resetRegisterForm}>
              <span><FaPaw aria-hidden="true" /></span>
              <div>
                <strong>다른 반려동물 추가하기</strong>
                <small>함께 생활하는 다른 아이도 등록해보세요.</small>
              </div>
              <FaArrowRight aria-hidden="true" />
            </button>
          </div>

          <button type="button" className="PetRegisterPage_CompleteMainLink" onClick={() => navigate("/main")}>
            메인으로 이동
            <FaArrowRight aria-hidden="true" />
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="PetRegisterPage">
      <header className="PetRegisterPage_Header">
        <button type="button" onClick={() => navigate("/main")}>
          <FaChevronLeft aria-hidden="true" />
          메인으로
        </button>
        <strong>반려동물 등록</strong>
        <span>모든 반려동물을 위한 프로필</span>
      </header>

      <section className="PetRegisterPage_Shell">
        <aside className="PetRegisterPage_Summary">
          <label className="PetRegisterPage_ImagePicker">
            <input type="file" accept="image/*" onChange={handleImageChange} disabled={isImagePreviewLoading} />
            {form.imageUrl ? <img src={String(form.imageUrl)} alt="" onLoad={() => setIsImagePreviewLoading(false)} onError={handleImagePreviewError} /> : <FaCamera aria-hidden="true" />}
            {form.imageUrl ? <></> : <span>대표 이미지</span>}
          </label>
          {isImagePreviewLoading && <p className="PetRegisterPage_ImageStatus">이미지를 준비하는 중입니다.</p>}
          {imagePreviewError && <p className="PetRegisterPage_ImageError">{imagePreviewError}</p>}
          <h1>{getDisplayValue(form.name, "새 반려동물")}</h1>
          <p>{selectedSpeciesLabel} · {String(form.breed || selectedBreedDisplay || "품종 미입력")}</p>
          <div className="PetRegisterPage_Stepper">
            {["기본 정보", "종별 정보", "확인"].map((label, index) => (
              <div key={label} className={step >= index + 1 ? "PetRegisterPage_Step isActive" : "PetRegisterPage_Step"}>
                <b>{index + 1}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
          {step === 3 && (
            <div className="PetRegisterPage_PrivacyNote">
              <strong>개인정보 보호 안내</strong>
              <p>등록 정보는 내 반려동물 프로필 관리와 맞춤 기능 제공에만 사용됩니다.</p>
            </div>
          )}
        </aside>

        <section className={isImagePreviewLoading ? "PetRegisterPage_FormCard isImageLoading" : "PetRegisterPage_FormCard"} aria-busy={isImagePreviewLoading}>
          <div className="PetRegisterPage_FormTitle">
            <span>STEP {step}</span>
            <h2>{step === 1 ? "기본 정보" : step === 2 ? `${selectedSpeciesLabel} 맞춤 정보` : "등록 정보 최종 확인"}</h2>
            <p>
              {step === 1
                ? "모든 종에서 공통으로 사용하는 정보를 입력해주세요."
                : step === 2
                  ? "선택한 종에 맞는 관리 정보를 추가로 입력해주세요."
                  : "입력하신 정보를 확인해주세요. 등록 완료 후 아래와 같은 프로필로 관리됩니다."}
            </p>
          </div>

          {step === 1 && (
            <>
              <div className="PetRegisterPage_SpeciesGrid">
                {speciesOptions.map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    className={selectedSpecies === item.key ? "PetRegisterPage_SpeciesButton isSelected" : "PetRegisterPage_SpeciesButton"}
                    onClick={() => toggleSpeciesSelection(item.key)}
                    disabled={isSpeciesSelectionLocked && selectedSpecies !== item.key}
                    aria-pressed={selectedSpecies === item.key}
                  >
                    <img src={item.image} alt="" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
              <div className="PetRegisterPage_FieldGrid">{commonFields.map(renderField)}</div>
            </>
          )}

          {step === 2 && (
            <div className="PetRegisterPage_FieldGrid">
              {isProfileAttributesLoading && <p className="PetRegisterPage_BreedState">맞춤 입력 항목을 불러오는 중입니다.</p>}
              {!isProfileAttributesLoading && profileAttributesError && <p className="PetRegisterPage_BreedState">{profileAttributesError}</p>}
              {!isProfileAttributesLoading && !profileAttributesError && profileAttributeFields.map(renderField)}
            </div>
          )}

          {step === 3 && (
            <div className="PetRegisterPage_ConfirmLayout">
              <div className="PetRegisterPage_ConfirmColumn">
                <section className="PetRegisterPage_ConfirmCard">
                  <div className="PetRegisterPage_ConfirmCardTitle">
                    <strong>기본 정보</strong>
                    <span>STEP 1</span>
                  </div>
                  <dl className="PetRegisterPage_ConfirmList">
                    {basicConfirmRows.map((row) => (
                      <div key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                <section className="PetRegisterPage_ConfirmCard">
                  <div className="PetRegisterPage_ConfirmCardTitle">
                    <strong>{selectedSpeciesLabel} 맞춤 정보</strong>
                    <span>STEP 2</span>
                  </div>
                  <dl className="PetRegisterPage_ConfirmList">
                    {speciesConfirmRows.map((row) => (
                      <div key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>

              <section className="PetRegisterPage_ProfilePreview">
                <div className="PetRegisterPage_ProfilePreviewHero">
                  <img src={String(form.imageUrl || selectedCategory.image)} alt="" />
                  <div>
                    <strong>{getDisplayValue(form.name, "새 반려동물")}</strong>
                    <p>{selectedSpeciesLabel} · {breedName}</p>
                    <span>{getProfileAgeLabel(form.birthDate, form.estimatedAge)} · {getDisplayValue(form.gender, "성별 미입력")}</span>
                  </div>
                </div>

                <div className="PetRegisterPage_ProfileTabs" aria-label="등록 후 프로필 메뉴 미리보기">
                  {["대시보드", "기록", "건강", "생활", "커뮤니티"].map((tab, index) => (
                    <span key={tab} className={index === 0 ? "isActive" : ""}>{tab}</span>
                  ))}
                </div>

                <div className="PetRegisterPage_ProfilePreviewGrid">
                  <div>
                    <span>건강 상태</span>
                    <strong>좋음</strong>
                    <p>등록 후 건강 기록을 한곳에서 관리할 수 있어요.</p>
                  </div>
                  <div>
                    <span>체중 변화</span>
                    <strong>{getWeightLabel(form.weight, "-")}</strong>
                    <p>최근 기록 기준으로 변화 추이를 확인합니다.</p>
                  </div>
                </div>

                <p className="PetRegisterPage_ProfilePreviewNote">
                  등록 완료 후 위와 같은 대시보드에서 관리할 수 있습니다.
                </p>
              </section>
            </div>
          )}

          <div className="PetRegisterPage_Actions">
            <button type="button" className="ghost" onClick={step === 1 ? () => navigate("/main") : prevStep}>
              {step === 1 ? "취소" : "이전"}
            </button>
            <div className="PetRegisterPage_SubmitWrap">
              <button type="button" disabled={!canProceed || (step === 3 && isSubmitting)} onClick={step === 3 ? handleRegisterTest : nextStep}>
                {step === 3 ? <><FaCheck aria-hidden="true" /> {isSubmitting ? "요청 중" : "등록 완료"}</> : "다음"}
              </button>
              {step < 3 && !canProceed && <small>필수 항목을 모두 입력해주세요.</small>}
              {step === 3 && <small>{submitMessage || "테스트 등록 요청만 전송합니다"}</small>}
            </div>
          </div>
          {isImagePreviewLoading && <div className="PetRegisterPage_ImageLoadingOverlay" role="status">대표 이미지를 준비하는 중입니다.</div>}
        </section>
      </section>
    </main>
  );
};

export { commonFields };
export default PetRegisterPage;
