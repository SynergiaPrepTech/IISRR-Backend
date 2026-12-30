import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeInstitute } from "./partner.serializer.js";
import {
  createInstitute,
  getInstitute,
  listInstitutes,
  removeInstitute,
  removeInstituteLogo,
  setInstituteLogo,
  updateInstitute,
} from "./partner.service.js";

const audit = (res, institute, change) => {
  res.locals.audit = {
    targetId: institute.id,
    details: { name: institute.name, change },
  };
};

export const list = asyncHandler(async (req, res) => {
  const institutes = await listInstitutes();
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    institutes.map(serializeInstitute),
  );
});

export const get = asyncHandler(async (req, res) => {
  const institute = await getInstitute(req.params.instituteId);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeInstitute(institute));
});

export const create = asyncHandler(async (req, res) => {
  const institute = await createInstitute(req.body);
  audit(res, institute, "added");
  return APIRES(
    res,
    HTTP_STATUS_CODE.CREATED,
    serializeInstitute(institute),
    "Institute added",
  );
});

export const update = asyncHandler(async (req, res) => {
  const institute = await updateInstitute(req.params.instituteId, req.body);
  audit(res, institute, "updated");
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeInstitute(institute),
    "Institute updated",
  );
});

export const setLogo = asyncHandler(async (req, res) => {
  const institute = await setInstituteLogo(req.params.instituteId, req.file);
  audit(res, institute, "logo updated");
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeInstitute(institute),
    "Logo updated",
  );
});

export const removeLogo = asyncHandler(async (req, res) => {
  const institute = await removeInstituteLogo(req.params.instituteId);
  audit(res, institute, "logo removed");
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeInstitute(institute),
    "Logo removed",
  );
});

export const remove = asyncHandler(async (req, res) => {
  const institute = await removeInstitute(req.params.instituteId);
  audit(res, institute, "deleted");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Institute deleted");
});
