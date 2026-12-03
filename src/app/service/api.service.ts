import {
  HttpClient,
  HttpEvent,
  HttpHandler,
  HttpHeaders,
  HttpInterceptor,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { TOKENS } from '../../environments/tokens';
import {
  Observable,
  ObservableInput,
  lastValueFrom,
  from,
  observable,
  of,
  switchMap,
  tap,
} from 'rxjs';
import {
  AadhaarMeta,
  Aadhaar_History,
  License_History,
  Pan_History,
  Voter_History,
} from '../models/aadhaar';
import { Facilities } from '../models/facilities';
import { NomineeDetails } from '../models/nominee-details';
import { PanMeta } from '../models/pan-meta';
import { BasicInfo } from '../models/basicInfo';
import { TermDeposite } from '../models/term-deposite';
import { ImageData } from '../models/image-data';
import { PersonalInfo } from '../models/personal-info';
import { GuarantorInfo } from '../models/guarantor-info';
import { Financial } from '../models/financial';
// import { keyframes } from '@angular/animations';
import { Property } from '../models/property';
import { LoanInfo } from '../models/loan-info';
import { OtherBankAccount } from '../models/other-bank-account';
import * as Forge from 'node-forge';
import { Buffer } from 'buffer';
import { ExtraInfo } from '../models/extra-info';
import { Documents } from '../models/documents';
import { RemarkModel } from '../models/remark-model';
import {
  DropdownTableFields,
  TableData,
} from '../admin-panel/masters/dropdown-models/dropdown-models';

@Injectable({
  providedIn: 'root',
})
export class ApiService implements HttpInterceptor {
  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    return from(this.encryptWithPublicKey(req)).pipe(
      switchMap((data: any) => {
        console.log('data of', data);
        return next.handle(data);
      }),
      // switchMap((event) =>  {
      //   from(this.decryptData(event))
      // }

      // )

      tap({
        next: (event) => {
          // if (event instanceof HttpResponse) {

          window.alert('Unauthorized access!');

          // }
          return event;
        },
      })
    );
  }

  constructor(private httpClient: HttpClient) { }

  httpHeaders = new HttpHeaders();
  options = {
    headers: this.httpHeaders,
  };

  public_key = TOKENS.RSA_KEYS.public_key;
  private_key = TOKENS.RSA_KEYS.private_key;
  server_publickey = TOKENS.RSA_KEYS.server_publickey;

  httpHeaderMain = new HttpHeaders({
    APIKEY: TOKENS.APIKEY,
    SUPPORTKEY: TOKENS.SUPPORTKEY,
    TOKEN: TOKENS.MAIN_TOKEN,
  });

  encryptWithPublicKey(valueToEncrypt: any): string {
    const rsa = Forge.pki.publicKeyFromPem(this.server_publickey);
    return window.btoa(rsa.encrypt(valueToEncrypt.toString()));
  }

  optionMain = {
    headers: this.httpHeaderMain,
  };

  verifyPanUrl = environment.verifyPanUrl;
  //aadhaarBaseUrl = "http://aadharverifybackend.kredpool.in/api/addhar/";

  baseUrl = environment.baseUrl;

  decryptData(data: any) {
    console.log('data in decryption', data.data);
    let data_ = Buffer.from(data.data, 'base64').toString();
    // let data_ = data;
    const rsa = Forge.pki.privateKeyFromPem(this.private_key);
    console.log('data_', data_);
    let data_2 = JSON.parse(rsa.decrypt(data_));
    console.log('data_2', data_2);
    return data_2;
  }

  login(username: string, password: string): Observable<any> {
    let data = {
      USER_NAME: username,
      PASSWORD: password,
    };

    return this.httpClient.post(
      this.baseUrl + 'user/login',
      data,
      this.optionMain
    );
  }

  //personal
  addBasic(data: BasicInfo): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'basicDetails/create',
      data,
      this.optionMain
    );
  }

  updateBasic(data: BasicInfo): Observable<any> {
    data.ROLE_ID = Number(sessionStorage.getItem('ROLE_ID'));
    return this.httpClient.post(
      this.baseUrl + 'basicDetails/update',
      data,
      this.optionMain
    );
  }

  getBasic(key: any): Observable<any> {
    let data = {
      ID: key,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'basicDetails/get',
      data,
      this.optionMain
    );
  }

  //term deposit
  addDeposite(data: TermDeposite): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'termDeposite/create',
      data,
      this.optionMain
    );
  }

  updateDeposite(data: TermDeposite): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'termDeposite/update',
      data,
      this.optionMain
    );
  }

  getDeposite(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'termDeposite/get',
      data,
      this.optionMain
    );
  }

  getInterestRateForAllAcc(params: any): Observable<any> {
    return this.httpClient.get(
      this.baseUrl + 'list_api/getInterestRateForAllAcc',
      Object.assign({}, this.optionMain, { params: params })
    );
  }

  //services
  addService(data: Facilities): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'facilities/create',
      data,
      this.optionMain
    );
  }

  updateService(data: Facilities): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'facilities/update',
      data,
      this.optionMain
    );
  }

  getService(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'facilities/get',
      data,
      this.optionMain
    );
  }

  //nominee
  addNominee(data: NomineeDetails): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'nomineeDetails/create',
      data,
      this.optionMain
    );
  }

  updateNominee(data: NomineeDetails): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'nomineeDetails/update',
      data,
      this.optionMain
    );
  }

  getNominee(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post<NomineeDetails>(
      this.baseUrl + 'nomineeDetails/get',
      data,
      this.optionMain
    );
  }

  deleteNominee(data: any): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'nomineeDetails/delete',
      data,
      this.optionMain
    );
  }


  // Applicant personal

  getAllAplicant(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'personalInformation/get',
      data,
      this.optionMain
    );
  }

  updateAplicant(data2: PersonalInfo): Observable<any> {
    let data: any = Object.assign({}, data2);
    data.CURRENT_AREA = (data.CURRENT_AREA ?? '').toString();
    data.PERMANENT_AREA = (data.PERMANENT_AREA ?? '').toString();
    data.CURRENT_CITY = (data.CURRENT_CITY ?? '').toString();
    data.PERMANENT_CITY = (data.PERMANENT_CITY ?? '').toString();
    data.CURRENT_TALUKA = (data.CURRENT_TALUKA ?? '').toString();
    data.PERMANENT_TALUKA = (data.PERMANENT_TALUKA ?? '').toString();
    data.CURRENT_DISTRICT = (data.CURRENT_DISTRICT ?? '').toString();
    data.PERMANENT_DISTRICT = (data.PERMANENT_DISTRICT ?? '').toString();
    data.CURRENT_STATE = (data.CURRENT_STATE ?? '').toString();
    data.PERMANENT_STATE = (data.PERMANENT_STATE ?? '').toString();
    return this.httpClient.post(
      this.baseUrl + 'personalInformation/update',
      data,
      this.optionMain
    );
  }

  // Applicant guarantor

  getAllGuarantor(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'guardianInformation/get',
      data,
      this.optionMain
    );
  }

  updateGuarantor(data2: GuarantorInfo): Observable<any> {
    let data = Object.assign({}, data2);
    data.CURRENT_AREA = data.CURRENT_AREA.toString();
    data.PERMANENT_AREA = data.PERMANENT_AREA.toString();
    data.CURRENT_CITY = data.CURRENT_CITY.toString();
    data.PERMANENT_CITY = data.PERMANENT_CITY.toString();
    data.CURRENT_TALUKA = data.CURRENT_TALUKA.toString();
    data.PERMANENT_TALUKA = data.PERMANENT_TALUKA.toString();
    data.CURRENT_DISTRICT = data.CURRENT_DISTRICT.toString();
    data.PERMANENT_DISTRICT = data.PERMANENT_DISTRICT.toString();
    data.CURRENT_STATE = data.CURRENT_STATE.toString();
    data.PERMANENT_STATE = data.PERMANENT_STATE.toString();
    return this.httpClient.post(
      this.baseUrl + 'guardianInformation/update',
      data,
      this.optionMain
    );
  }

  // applicant Financial

  getAllFinancial(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'financialInformation/get',
      data,
      this.optionMain
    );
  }

  getFinancial(applicant_id: any, applicant_no: any): Observable<any> {
    let data = {
      APPLICANT_ID: applicant_id,
      APPLICANT_NO: applicant_no,
    };
    return this.httpClient.post(
      this.baseUrl + 'financialInformation/get',
      data,
      this.optionMain
    );
  }

  createFinancial(data: Financial): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'financialInformation/create',
      data,
      this.optionMain
    );
  }

  updateFinancial(data: Financial): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'financialInformation/update',
      data,
      this.optionMain
    );
  }

  // applicant Property
  getAllProperty(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'propertyInformation/get',
      data,
      this.optionMain
    );
  }

  getProperty(applicant_id: any, applicant_no: any): Observable<any> {
    let data = {
      APPLICANT_ID: applicant_id,
      APPLICANT_NO: applicant_no,
    };
    return this.httpClient.post(
      this.baseUrl + 'propertyInformation/get',
      data,
      this.optionMain
    );
  }

  createProperty(data: Property): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'propertyInformation/create',
      data,
      this.optionMain
    );
  }

  updateProperty(data: Property): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'propertyInformation/update',
      data,
      this.optionMain
    );
  }

  //applicant loanInfo

  getAllLoanInfo(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'loanInformation/get',
      data,
      this.optionMain
    );
  }

  getLoanInfo(applicant_id: any, applicant_no: any): Observable<any> {
    let data = {
      APPLICANT_ID: applicant_id,
      APPLICANT_NO: applicant_no,
    };
    return this.httpClient.post(
      this.baseUrl + 'loanInformation/get',
      data,
      this.optionMain
    );
  }

  createLoanInfo(data: LoanInfo): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'loanInformation/create',
      data,
      this.optionMain
    );
  }

  updateLoanInfo(data: LoanInfo): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'loanInformation/update',
      data,
      this.optionMain
    );
  }

  //applicant other Bank account

  getAllOtherAccount(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'otherBankAccounts/get',
      data,
      this.optionMain
    );
  }

  getOtherAccount(applicant_id: any, applicant_no: any): Observable<any> {
    let data = {
      APPLICANT_ID: applicant_id,
      APPLICANT_NO: applicant_no,
    };
    return this.httpClient.post(
      this.baseUrl + 'otherBankAccounts/get',
      data,
      this.optionMain
    );
  }

  createOtherAccount(data: OtherBankAccount): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'otherBankAccounts/create',
      data,
      this.optionMain
    );
  }

  updateOtherAccount(data: OtherBankAccount): Observable<any> {
    return this.httpClient.post(
      this.baseUrl + 'otherBankAccounts/update',
      data,
      this.optionMain
    );
  }

  // wecam

  postImageFile(data: ImageData): Observable<any> {
    return this.httpClient.post<any>(
      this.baseUrl + 'applicantsPhoto/upload',
      data,
      this.optionMain
    );
  }

  getAllApplicantPhoto(key: any): Observable<any> {
    let data = {
      APPLICANT_ID: key,
    };
    return this.httpClient.post(
      this.baseUrl + 'applicantsPhoto/getAllApplicants',
      data,
      this.optionMain
    );
  }

  //draft

  getDraft(
    pageSize: number,
    pageIndex: number,
    user_data: any,
    filter: any
  ): Observable<any> {
    let data = {
      pageSize: pageSize,
      pageIndex: pageIndex,
      user_details: user_data,
      filter: filter,
    };
    return this.httpClient.post(
      this.baseUrl + 'basicDetails/getAll',
      data,
      this.optionMain
    );
  }
  // aadhaar

  // GetAllAadhaarData(): Observable<any> {
  //   return this.httpClient.get(this.aadhaarBaseUrl + "get", this.options)
  // }

  // PostAadharData(data: any): Observable<any> {
  //   return this.httpClient.post<any>(this.aadhaarBaseUrl + "create", data)
  // }

  // Aadhaar_GetOTP(data: AadhaarMeta): Observable<any> {
  //   const token = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJmcmVzaCI6ZmFsc2UsImlhdCI6MTcxNTY5MjMyNiwianRpIjoiNzcxMzZmYWEtYzM2MC00MDY5LWIzZGUtODMyNWVmZmYwZWEwIiwidHlwZSI6ImFjY2VzcyIsImlkZW50aXR5IjoiZGV2LnVzZXJuYW1lXzJ2MHBpZGNhdHlpdTJvcjVmbjV5OG96aG9oc0BzdXJlcGFzcy5pbyIsIm5iZiI6MTcxNTY5MjMyNiwiZXhwIjoyMDMxMDUyMzI2LCJlbWFpbCI6InVzZXJuYW1lXzJ2MHBpZGNhdHlpdTJvcjVmbjV5OG96aG9oc0BzdXJlcGFzcy5pbyIsInRlbmFudF9pZCI6Im1haW4iLCJ1c2VyX2NsYWltcyI6eyJzY29wZXMiOlsidXNlciJdfX0.7Mz0n2rBsMQUpu0m6-AYn7ZaSrUkiprnhANo3678wIc';
  //   this.httpHeaders = new HttpHeaders({
  //     'Content-Type': 'application/json',
  //     'Authorization': `Bearer ${token}`
  //   });
  //   this.options = {
  //     headers: this.httpHeaders
  //   };
  //   return this.httpClient.post<any>(this.genAadhaarOtpUrl, JSON.stringify(data), this.options);
  // }

  private signInUrl =
    'https://lvf.listspl.com:1355/ListValidationFramework/api/auth/signIn';

  genAadhaarOtpUrl =
    'https://lvf.listspl.com:1355/ListValidationFramework/validator/aadhaar_sendotp';
  getAadhaarDataUrl =
    'https://lvf.listspl.com:1355/ListValidationFramework/validator/aadhaar_verifyotp';

  generateToken(): Observable<any> {
    const req = {
      userName: TOKENS.AADHAAR_AUTH.userName,
      password: TOKENS.AADHAAR_AUTH.password,
    };
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      bankName: 'Kredpool Solutions Pvt Ltd',
      branchName: 'HEAD Office',
      userName: 'KredpoolUser',
      callerSystem: 'SysKred',
    });

    return this.httpClient.post(this.signInUrl, req, { headers });
  }

  /** -----------------------------------------
   * Aadhaar_GetData
   * ----------------------------------------- */
  Aadhaar_GetData(data: AadhaarMeta): Observable<any> {
    return this.generateToken().pipe(
      switchMap((result: any) => {
        const token = result.token;

        const headers = new HttpHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          bankName: 'Kredpool Solutions Pvt Ltd',
          branchName: 'HEAD Office',
          userName: 'KredpoolUser',
          callerSystem: 'SysKred',
        });

        const payload: any = {
          client_id: data.client_id ? data.client_id.trim() : '',
          otp: data.otp ? data.otp.toString().trim() : '',
        };

        if (data.id_number) {
          payload.id_number = data.id_number.trim();
        }

        return this.httpClient.post(this.getAadhaarDataUrl, payload, { headers });
      })
    );
  }

  /** -----------------------------------------
   * Aadhaar_GetOTP
   * ----------------------------------------- */
  Aadhaar_GetOTP(data: AadhaarMeta): Observable<any> {
    return this.generateToken().pipe(
      switchMap((result: any) => {
        const token = result.token;

        const headers = new HttpHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          bankName: 'Kredpool Solutions Pvt Ltd',
          branchName: 'HEAD Office',
          userName: 'KredpoolUser',
          callerSystem: 'SysKred',
        });

        const payload: any = {
          id_number: data.id_number ? data.id_number.trim() : ''
        };

        return this.httpClient.post(this.genAadhaarOtpUrl, payload, { headers });
      })
    );
  }

  Pan_Verify(data: PanMeta): Observable<any> {
    const token = TOKENS.PAN_VERIFY_TOKEN;
    this.httpHeaders = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });
    this.options = {
      headers: this.httpHeaders,
    };
    return this.httpClient.post<any>(
      this.verifyPanUrl,
      JSON.stringify(data),
      this.options
    );
  }

  getSideMenu(role_id: any) {
    let data = {
      ROLE_ID: role_id,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'componunts/getComponunts',
      data,
      this.optionMain
    );
  }

  getUser(arg: { role_id?: number; branch_id?: number; user_id?: number }) {
    let data = {
      ROLE_ID: arg.role_id,
      BRANCH_ID: arg.branch_id,
      ID: arg.user_id,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'user/getUser',
      data,
      this.optionMain
    );
  }

  getTabs(applicant_id: number, role_id: any, track_id: any) {
    let data = {
      APPLICANT_ID: applicant_id,
      ROLE_ID: role_id,
      TRACK_ID: track_id,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'tabs/getTabs',
      data,
      this.optionMain
    );
  }

  updateTab(data: ExtraInfo) {
    return this.httpClient.post<any>(
      this.baseUrl + 'extraInformation/update',
      data,
      this.optionMain
    );
  }

  getDocument(applicant_id: number, applicant_no: number | null) {
    let data = {
      APPLICANT_ID: applicant_id,
      APPLICANT_NO: applicant_no,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'applicantDocuments/getAllApplicants',
      data,
      this.optionMain
    );
  }
  createDocument(data: Documents) {
    return this.httpClient.post<any>(
      this.baseUrl + 'applicantDocuments/create',
      data,
      this.optionMain
    );
  }

  updateDocument(data: Documents) {
    return this.httpClient.post<any>(
      this.baseUrl + 'applicantDocuments/upload',
      data,
      this.optionMain
    );
  }

  private cleanMasterCode(val: any): string {
    if (val === undefined || val === null) return '';
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') return '';
    return str.replace(/'/g, "''");
  }

  private async queryMasterPrimaryId(masterCode: number, clauses: string[]): Promise<number | null> {
    if (clauses.length === 0) return null;
    try {
      const filter = ` AND ${clauses.join(' AND ')} LIMIT 1`;
      const res: any = await lastValueFrom(this.getMasters(masterCode, filter));
      if (res?.code == 200 && Array.isArray(res.data) && res.data.length > 0) {
        const id = Number(res.data[0].ID);
        return !isNaN(id) && id > 0 ? id : null;
      }
    } catch (err) {
      console.error(`Error querying master ${masterCode}:`, err);
    }
    return null;
  }

  async resolveCbsAddresses(rawAddresses: any): Promise<Record<string, any>> {
    const rawList = Array.isArray(rawAddresses)
      ? rawAddresses
      : rawAddresses && typeof rawAddresses === 'object'
        ? [rawAddresses]
        : [];
    if (rawList.length === 0) return {};

    const resolvedByType: Record<string, any> = {};
    for (const addr of rawList) {
      if (!addr || typeof addr !== 'object') continue;
      const typeKey = this.cleanMasterCode(addr.ADDRESSTYPE).toUpperCase() || 'P';
      if (resolvedByType[typeKey]) continue;

      const stateCode = this.cleanMasterCode(addr.STATEID);
      const distCode = this.cleanMasterCode(addr.DISTRICTID);
      const talukaCode = this.cleanMasterCode(addr.TALUKAID);
      const cityCode = this.cleanMasterCode(addr.CITYID);
      const areaCode = this.cleanMasterCode(addr.AREAID);
      const pincode = this.cleanMasterCode(addr.PINCODE);

      const stateId = stateCode
        ? await this.queryMasterPrimaryId(13, [`TRIM(STATEID) = '${stateCode}'`])
        : null;
      const districtId = stateCode && distCode
        ? await this.queryMasterPrimaryId(14, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`])
        : null;
      const talukaId = stateCode && distCode && talukaCode
        ? await this.queryMasterPrimaryId(15, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`, `TRIM(TALUKAID) = '${talukaCode}'`])
        : null;

      let cityId = stateCode && distCode && talukaCode && cityCode
        ? await this.queryMasterPrimaryId(16, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`, `TRIM(TALUKAID) = '${talukaCode}'`, `TRIM(CITYID) = '${cityCode}'`])
        : null;
      if (!cityId && stateCode && distCode && cityCode) {
        cityId = await this.queryMasterPrimaryId(16, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`, `TRIM(CITYID) = '${cityCode}'`]);
      }

      let areaId = stateCode && distCode && talukaCode && cityCode && areaCode
        ? await this.queryMasterPrimaryId(17, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`, `TRIM(TALUKAID) = '${talukaCode}'`, `TRIM(CITYID) = '${cityCode}'`, `TRIM(AREAID) = '${areaCode}'`])
        : null;
      if (!areaId && stateCode && distCode && pincode && areaCode) {
        areaId = await this.queryMasterPrimaryId(17, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`, `TRIM(AREA_PINCODE) = '${pincode}'`, `TRIM(AREAID) = '${areaCode}'`]);
      }
      if (!areaId && stateCode && distCode && cityCode && areaCode) {
        areaId = await this.queryMasterPrimaryId(17, [`TRIM(STATEID) = '${stateCode}'`, `TRIM(DISTRICTID) = '${distCode}'`, `TRIM(CITYID) = '${cityCode}'`, `TRIM(AREAID) = '${areaCode}'`]);
      }

      const addrParts: string[] = [];
      for (const p of [addr.FLATPLOTNO, addr.FLOORNO, addr.APARTMENTBUILDING, addr.STREETNAME]) {
        const v = this.cleanMasterCode(p);
        if (v && !addrParts.includes(v)) addrParts.push(v);
      }
      const line1 = this.cleanMasterCode(addr.ADDRESSLINE1);
      const landmarkRaw = this.cleanMasterCode(addr.LANDMARK);
      let addressLine = addrParts.join(', ');
      if (!addressLine && line1) addressLine = line1;

      const landmarkParts: string[] = [];
      if (line1 && line1 !== addressLine) landmarkParts.push(line1);
      if (landmarkRaw && !landmarkParts.includes(landmarkRaw)) landmarkParts.push(landmarkRaw);

      resolvedByType[typeKey] = {
        STATE: stateId,
        DISTRICT: districtId,
        TALUKA: talukaId,
        CITY: cityId,
        AREA: areaId,
        PINCODE: pincode,
        ADDRESS: addressLine,
        LANDMARK: landmarkParts.join(', '),
      };
    }

    const out: Record<string, any> = {};
    const perm = resolvedByType['P'] || {};
    const curr = resolvedByType['C'] || resolvedByType['R'] || resolvedByType['P'] || {};
    const off = resolvedByType['O'] || {};

    for (const [prefix, src] of [['PERMANENT', perm], ['CURRENT', curr], ['OFFICE', off]] as Array<[string, any]>) {
      for (const level of ['STATE', 'DISTRICT', 'TALUKA', 'CITY', 'AREA']) {
        if (src[level] && Number(src[level]) > 0) {
          out[`${prefix}_${level}`] = Number(src[level]);
        }
      }
      for (const txt of ['PINCODE', 'ADDRESS', 'LANDMARK']) {
        if (src[txt]) {
          out[`${prefix}_${txt}`] = src[txt];
        }
      }
    }
    return out;
  }

  async syncCbsApplicantDetails(
    applicantId: number,
    applicantNo: number,
    cbsPersonalData: any,
    annualIncome?: string
  ): Promise<void> {
    if (!applicantId || !applicantNo) return;

    const tasks: Promise<any>[] = [];

    if (cbsPersonalData && typeof cbsPersonalData === 'object' && Object.keys(cbsPersonalData).length > 0) {
      tasks.push((async () => {
        try {
          const res: any = await lastValueFrom(this.getAllAplicant(applicantId));
          const list: any[] = Array.isArray(res?.data) ? res.data : [];
          const existing = list.find((item) => Number(item.APPLICANT_NO) === Number(applicantNo));
          if (!existing || !existing.ID) return;

          const merged: any = { ...existing };
          const stringCodeFields = new Set([
            'PROFESSION', 'RISK_CATEGORY', 'SPECIAL_CATEGORY', 'RELIGION', 'CASTE',
            'ID_PROOF', 'PERMANENT_ADDRESS_PROOF', 'FATHER_TITLE', 'MOTHER_TITLE',
            'MARITAL_STATUS', 'FATHER_OR_SPOUSE', 'TYPE_OF_DISABILITY',
          ]);

          for (const key of Object.keys(cbsPersonalData)) {
            const val = cbsPersonalData[key];
            if (val !== undefined && val !== null && val !== '') {
              merged[key] = stringCodeFields.has(key) ? String(val).trim() : val;
            }
          }

          await lastValueFrom(this.updateAplicant(merged));
        } catch (err) {
          console.error(`Error syncing CBS personal info for applicant ${applicantNo}:`, err);
        }
      })());
    }

    const cleanIncome = annualIncome ? String(annualIncome).replace(/[^0-9]/g, '') : '';
    if (cleanIncome) {
      tasks.push((async () => {
        try {
          const finRes: any = await lastValueFrom(this.getFinancial(applicantId, applicantNo));
          const finList: any[] = Array.isArray(finRes?.data) ? finRes.data : [];
          if (finList.length > 0 && finList[0].ID) {
            await lastValueFrom(
              this.updateFinancial({
                ...finList[0],
                APPLICANT_ID: applicantId,
                APPLICANT_NO: applicantNo,
                INCOME: cleanIncome,
              } as Financial)
            );
          } else {
            await lastValueFrom(
              this.createFinancial({
                APPLICANT_ID: applicantId,
                APPLICANT_NO: applicantNo,
                INCOME: cleanIncome,
              } as Financial)
            );
          }
        } catch (err) {
          console.error(`Error syncing CBS annual income for applicant ${applicantNo}:`, err);
        }
      })());
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
  }

  async syncCbsKycDocuments(applicantId: number, applicantNo: number, kycImages: any): Promise<void> {
    if (!applicantId || !applicantNo || !kycImages || typeof kycImages !== 'object') {
      return;
    }

    const targets: Array<{ matchNames: string[]; dataUrl: string }> = [];
    if (kycImages.PHOTO) {
      targets.push({ matchNames: ['applicant photo'], dataUrl: kycImages.PHOTO });
    }
    if (kycImages.ID_PROOF_IMAGE) {
      targets.push({ matchNames: ['applicant id proof'], dataUrl: kycImages.ID_PROOF_IMAGE });
    }
    if (kycImages.ADDRESS_PROOF_IMAGE) {
      targets.push({ matchNames: ['applicant address proof'], dataUrl: kycImages.ADDRESS_PROOF_IMAGE });
    }
    const signDataUrl = kycImages.SIGN_IMAGE || kycImages.SIGNATURE_IMAGE;
    if (signDataUrl) {
      targets.push({ matchNames: ['signature', 'sign', 'applicant signature'], dataUrl: signDataUrl });
    }
    if (targets.length === 0) {
      return;
    }

    try {
      const docsRes: any = await lastValueFrom(this.getDocument(applicantId, applicantNo));
      const docs: Documents[] = Array.isArray(docsRes?.data) ? docsRes.data : [];
      const uploadCalls: Promise<any>[] = [];

      for (const target of targets) {
        const matchedDoc = docs.find((d) =>
          target.matchNames.includes(String(d.DOCUMENT_NAME || '').trim().toLowerCase())
        );
        if (matchedDoc && matchedDoc.ID) {
          const mimeType = String(target.dataUrl).toLowerCase().startsWith('data:image/png')
            ? 'image/png'
            : 'image/jpeg';
          const payload: Documents = {
            ...matchedDoc,
            APPLICANT_ID: applicantId,
            APPLICANT_NO: applicantNo,
            FILE_TYPE: mimeType,
            IMAGE_DATA: target.dataUrl,
            IS_APPROVED_CHECKER: false,
            IS_APPROVED_VERIFIER: false,
          };
          uploadCalls.push(
            lastValueFrom(this.updateDocument(payload)).catch((err) =>
              console.error(`Failed to upload CBS KYC doc (${matchedDoc.DOCUMENT_NAME}):`, err)
            )
          );
        }
      }

      if (kycImages.PHOTO) {
        uploadCalls.push(
          lastValueFrom(
            this.postImageFile({
              APPLICANT_ID: applicantId,
              APPLICANT_NO: applicantNo,
              IMAGE_DATA: kycImages.PHOTO,
            } as ImageData)
          ).catch((err) => console.error('Failed to upload CBS applicant photo:', err))
        );
      }

      if (uploadCalls.length > 0) {
        await Promise.all(uploadCalls);
      }
    } catch (err) {
      console.error('Error syncing CBS KYC documents:', err);
    }
  }

  private readonly NOMINEE_RELATION_LABELS: Record<string, NomineeDetails['RELATION']> = {
    father: 'A',
    mother: 'B',
    brother: 'C',
    sister: 'D',
    son: 'E',
    daughter: 'F',
    husband: 'G',
    wife: 'H',
    grandfather: 'I',
    grandmother: 'J',
    aunty: 'K',
    aunt: 'K',
    cousin: 'L',
    daughterinlaw: 'M',
    fatherinlaw: 'N',
    friend: 'O',
    granddaughter: 'P',
    grandson: 'Q',
    motherinlaw: 'R',
    nephew: 'S',
    uncle: 'T',
    sisterinlaw: 'U',
    other: 'V',
  };

  private formatCbsNomineeDob(raw: any): string {
    if (raw === undefined || raw === null) return '';
    const val = String(raw).trim();
    if (!val || val.toLowerCase() === 'null' || val.toLowerCase() === 'undefined') return '';

    if (/^\d{4}-\d{2}-\d{2}T/.test(val)) {
      const dt = new Date(val);
      if (!isNaN(dt.getTime())) {
        const ist = new Date(dt.getTime() + 5.5 * 60 * 60 * 1000);
        const dd = String(ist.getUTCDate()).padStart(2, '0');
        const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
        const yyyy = String(ist.getUTCFullYear());
        return `${dd}/${mm}/${yyyy}`;
      }
    }

    const parts = val.split(' ')[0].split('T')[0].replace(/[-.]/g, '/').split('/').filter(Boolean);
    if (parts.length !== 3) return '';
    if (parts[0].length === 4) {
      return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    if (parts[2].length === 4) {
      return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
    }
    return '';
  }

  calculateAgeFromDDMMYYYY(dobStr: any): number {
    if (!dobStr || typeof dobStr !== 'string') return 0;
    const parts = dobStr.trim().split('/');
    if (parts.length !== 3) return 0;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    if (!year || year <= 1900 || month < 1 || month > 12 || day < 1 || day > 31) return 0;
    const today = new Date();
    let age = today.getFullYear() - year;
    const mDiff = today.getMonth() + 1 - month;
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
      age--;
    }
    return age >= 0 ? age : 0;
  }

  private mapCbsNomineeRelation(rawRel: any): { relation: NomineeDetails['RELATION']; otherRelation: string } {
    if (rawRel === undefined || rawRel === null) return { relation: '', otherRelation: '' };
    const clean = String(rawRel).trim();
    if (!clean || clean.toLowerCase() === 'null' || clean.toLowerCase() === 'undefined') {
      return { relation: '', otherRelation: '' };
    }
    const upper = clean.toUpperCase();
    if (/^[A-V]$/.test(upper)) {
      return { relation: upper as NomineeDetails['RELATION'], otherRelation: '' };
    }
    const norm = clean.toLowerCase().replace(/[^a-z]/g, '');
    const matched = this.NOMINEE_RELATION_LABELS[norm];
    if (matched) {
      return { relation: matched, otherRelation: '' };
    }
    return { relation: 'V', otherRelation: clean };
  }

  mapCbsNominees(rawNominees: any): NomineeDetails[] {
    const list = Array.isArray(rawNominees)
      ? rawNominees
      : rawNominees && typeof rawNominees === 'object'
        ? [rawNominees]
        : [];
    if (list.length === 0) return [];

    const cleanStr = (v: any): string => {
      if (v === undefined || v === null) return '';
      const s = String(v).trim();
      return !s || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined' ? '' : s;
    };

    const mapped: NomineeDetails[] = [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const name = cleanStr(raw.NOMINEE_NAME || raw.NOM_NAME);
      const address = cleanStr(raw.NOMINEE_ADDRESS || raw.NOM_ADDR);
      if (!name && !address) continue;

      const dob = this.formatCbsNomineeDob(raw.DOB || raw.NOMINEE_DOB || raw.NOM_BIRDT);
      const age = this.calculateAgeFromDDMMYYYY(dob);
      const { relation, otherRelation } = this.mapCbsNomineeRelation(raw.RELATION || raw.NOM_RELAT);
      const rawType = cleanStr(raw.NOMINATION_TYPE || raw.NOMINEE_TYPE).toUpperCase();
      const nominationType: 'Simultaneous' | 'Successive' =
        rawType === 'SC' || rawType === 'SUCCESSIVE' ? 'Successive' : 'Simultaneous';
      const guardianName = cleanStr(raw.APONITED_NAME || raw.GUARDIAN_NAME || raw.NOMDTLR_CARETAKER);
      const guardianAddr = cleanStr(raw.APONITED_ADDRESS || raw.GUARDIAN_ADDRESS);
      const isMinor =
        raw.IS_MINOR === true ||
        raw.IS_MINOR === 1 ||
        raw.IS_MINOR === '1' ||
        (age > 0 && age < 18) ||
        rawType === 'M' ||
        cleanStr(raw.MINOR).toUpperCase() === 'Y' ||
        !!guardianName;
      const rawPct = Number(raw.SHARE_PERCENTAGE ?? raw.NOM_PER ?? raw.PERCENTAGE ?? 0);

      const nom = new NomineeDetails();
      nom.NOMINEE_NAME = name;
      nom.NOMINEE_ADDRESS = address;
      nom.DOB = dob;
      nom.NOMINEE_AGE = age;
      nom.IS_MINOR = isMinor;
      nom.RELATION = relation;
      nom.OTHER_RELATION = cleanStr(raw.OTHER_RELATION) || otherRelation;
      nom.APONITED_NAME = guardianName;
      nom.APONITED_ADDRESS = guardianAddr;
      nom.NOMINATION_TYPE = nominationType;
      nom.SHARE_PERCENTAGE = !isNaN(rawPct) && rawPct > 0 ? rawPct : 0;
      (nom as any).NOMINEE_DOB = dob;
      mapped.push(nom);
      if (mapped.length >= 4) break;
    }

    if (
      mapped.length > 0 &&
      mapped.every((m) => !m.SHARE_PERCENTAGE) &&
      mapped[0].NOMINATION_TYPE === 'Simultaneous'
    ) {
      const basePct = Math.floor(100 / mapped.length);
      let rem = 100 - basePct * mapped.length;
      for (let i = 0; i < mapped.length; i++) {
        mapped[i].SHARE_PERCENTAGE = basePct + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
      }
    }

    return mapped;
  }

  async syncCbsNominees(applicantId: number, nominees: NomineeDetails[]): Promise<void> {
    if (!applicantId || !Array.isArray(nominees) || nominees.length === 0) {
      return;
    }
    try {
      const existingRes: any = await lastValueFrom(this.getNominee(applicantId));
      const existing: any[] = Array.isArray(existingRes?.data) ? existingRes.data : [];
      if (existing.length > 0) {
        return;
      }

      for (const nom of nominees.slice(0, 4)) {
        const payload: any = {
          ...nom,
          APPLICANT_ID: applicantId,
          IS_MINOR: nom.IS_MINOR ? 1 : 0,
          NOMINEE_DOB: (nom as any).NOMINEE_DOB || nom.DOB,
        };
        await lastValueFrom(this.addNominee(payload)).catch((err) =>
          console.error('Failed to sync CBS nominee:', err)
        );
      }
    } catch (err) {
      console.error('Error syncing CBS nominees:', err);
    }
  }

  updateSingleDocument(data: Documents) {
    return this.httpClient.post<any>(
      this.baseUrl + 'applicantDocuments/update',
      data,
      this.optionMain
    );
  }

  getEmailOtp(email: string) {
    let data = {
      EMAIL: email,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'emailVerification/sendAndVerifyOtp',
      data,
      this.optionMain
    );
  }

  verifyEmail(otp: string, email: string) {
    let data = {
      EMAIL: email,
      OTP: otp,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'emailVerification/verifyOtp',
      data,
      this.optionMain
    );
  }

  createAadhaarData(data: Aadhaar_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'aadhaar/create',
      data,
      this.optionMain
    );
  }

  updateAadhaarData(data: Aadhaar_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'aadhaar/update',
      data,
      this.optionMain
    );
  }

  getAadhaarData(applicant_no: number, aadhaar_no: string) {
    let data = {
      APPLICANT_NO: applicant_no,
      AADHAAR_NUMBER: aadhaar_no,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'aadhaar/get',
      data,
      this.optionMain
    );
  }

  createPanData(data: Pan_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'pan/create',
      data,
      this.optionMain
    );
  }

  getPanData(applicant_no: number, pan_no: string) {
    let data = {
      APPLICANT_NO: applicant_no,
      PAN_NUMBER: pan_no,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'pan/get',
      data,
      this.optionMain
    );
  }

  updatePanData(data: Pan_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'pan/update',
      data,
      this.optionMain
    );
  }

  //Address Api

  getState() {
    return this.httpClient.post<any>(
      this.baseUrl + 'pincode/getState',
      '',
      this.optionMain
    );
  }

  getDistrict(state_name: string) {
    let filter = {
      filter: state_name,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'pincode/getDistrict',
      filter,
      this.optionMain
    );
  }

  getTaluka(district_name: string) {
    let filter = {
      filter: district_name,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'pincode/getTaluka',
      filter,
      this.optionMain
    );
  }

  getVillage(taluka_name: string) {
    let filter = {
      filter: taluka_name,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'pincode/getVillage',
      filter,
      this.optionMain
    );
  }

  // End Address Api

  // voter id and License api

  voterID_License_token = TOKENS.VOTER_ID_LICENSE_TOKEN;
  voterID_License_httpHeaders = new HttpHeaders({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${this.voterID_License_token}`,
  });
  voterID_License_options = {
    headers: this.voterID_License_httpHeaders,
  };

  getVoterIDData(voter_id: string) {
    let data = {
      id_number: voter_id,
    };

    return this.httpClient.post<any>(
      'https://sandbox.surepass.io/api/v1/voter-id/voter-id',
      JSON.stringify(data),
      this.voterID_License_options
    );
  }

  getLicenseData(license_no: string, dob: string) {
    let data = {
      id_number: license_no,
      dob: dob,
    };

    return this.httpClient.post<any>(
      'https://sandbox.surepass.io/api/v1/driving-license/driving-license',
      JSON.stringify(data),
      this.voterID_License_options
    );
  }

  getPassportDetails(passportID: string) {
    let url = `https://sandbox.surepass.io/api/v1/passport/passport/${passportID}`;

    return this.httpClient.get<any>(url, this.voterID_License_options);
  }

  createVoterHistory(Voter: Voter_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'voterId/create',
      Voter,
      this.optionMain
    );
  }

  getVoterHistory(voter_id: string) {
    let data = {
      EPIC_NO: voter_id,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'voterId/get',
      data,
      this.optionMain
    );
  }

  updateVoterHistory(Voter: Voter_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'voterId/update',
      Voter,
      this.optionMain
    );
  }

  createLicenseHistory(License: License_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'license/create',
      License,
      this.optionMain
    );
  }

  getLicenseHistory(license_no: string) {
    let data = {
      LICENSE_NUMBER: license_no,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'license/get',
      data,
      this.optionMain
    );
  }

  updateLicenseHistory(License: License_History) {
    return this.httpClient.post<any>(
      this.baseUrl + 'license/update',
      License,
      this.optionMain
    );
  }

  // End voter id and License api

  getStatusList() {
    return this.httpClient.post<any>(
      this.baseUrl + 'status/getList',
      '',
      this.optionMain
    );
  }

  getUserBranch(branch_id?: number) {
    let data = {
      BRANCH_ID: branch_id,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'user/getUserBranch',
      data,
      this.optionMain
    );
  }

  getUserRole(role_id?: number) {
    let data = {
      ROLE_ID: role_id,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'user/getUserRole',
      data,
      this.optionMain
    );
  }

  getAllRemark(applicant_id: number) {
    let data = {
      APPLICANT_ID: applicant_id,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'remark/getAll',
      data,
      this.optionMain
    );
  }

  createRemark(data: RemarkModel) {
    return this.httpClient.post<any>(
      this.baseUrl + 'remark/create',
      data,
      this.optionMain
    );
  }

  // master module

  getAllDropdown(filter: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/get',
      filter,
      this.optionMain
    );
  }

  createDropdown(data: TableData) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/create',
      data,
      this.optionMain
    );
  }

  updateDropdown(data: TableData) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/update',
      data,
      this.optionMain
    );
  }

  deleteDropdown(data: TableData) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/delete',
      data,
      this.optionMain
    );
  }

  getDropdownFields(filter: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/getFields',
      filter,
      this.optionMain
    );
  }

  createFields(data: DropdownTableFields) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/createFields',
      data,
      this.optionMain
    );
  }

  updateFields(data: DropdownTableFields) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/updateFields',
      data,
      this.optionMain
    );
  }

  deleteFileds(data: DropdownTableFields) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/deleteFields',
      data,
      this.optionMain
    );
  }

  getDropdownItems(filter: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/getValues',
      filter,
      this.optionMain
    );
  }

  createDropdownItems(data: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/createValues',
      data,
      this.optionMain
    );
  }

  updateDropdownItems(data: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/updateValues',
      data,
      this.optionMain
    );
  }

  deleteDropdownItems(data: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'dropdownMaster/deleteValues',
      data,
      this.optionMain
    );
  }

  getAllBranch() {
    return this.httpClient.post<any>(
      this.baseUrl + 'branch/get',
      '',
      this.optionMain
    );
  }

  onBoardCustomer(applicant_id: number, testMode: boolean = false) {
    let data = {
      APPLICANT_ID: applicant_id,
      TEST_MODE: testMode
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'list_api/onBoardCustomer',
      data,
      this.optionMain
    );
  }

  getMasters(code: number, filter = '') {
    let data = {
      code: code,
      filter: filter,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'list_api/getMasters',
      data,
      this.optionMain
    );
  }

  searchCustomer(
    customer_id: string,
    aadhaar_no?: string,
    pan_no?: string,
    mode = 'CUSTOMER_ID'
  ) {
    let data = {
      CUSTOMER_ID: customer_id,
      AADHAAR_NO: aadhaar_no,
      PAN_NO: pan_no,
      mode: mode,
    };

    return this.httpClient.post(
      this.baseUrl + 'list_api/getCustomer',
      data,
      this.optionMain
    );
  }

  //doc verify API

  checkSufBal(doc_type: number) {
    let data = {
      DOC_TYPE: doc_type,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/checkSufBal',
      data,
      this.optionMain
    );
  }

  setBalance(new_balance: number) {
    let data = {
      NEW_BALANCE: new_balance,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/setBalance',
      data,
      this.optionMain
    );
  }

  getBalance() {
    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/getBalance',
      '',
      this.optionMain
    );
  }

  docVerifyHit(branch_id: number, user_id: number, doc_id: number) {
    let data = {
      BRANCH_ID: branch_id,
      USER_ID: user_id,
      DOC_TYPE: doc_id,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/hit',
      data,
      this.optionMain
    );
  }

  getHitHistory(branch: any) {
    let data = {
      BRANCH: branch,
    };

    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/getHits',
      data,
      this.optionMain
    );
  }

  getDocVerifyRates() {
    let data = {};

    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/getRates',
      data,
      this.optionMain
    );
  }

  setDocVerifyRate(data: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'doc_verify/setRate',
      data,
      this.optionMain
    );
  }

  getPasswordPolicyData() {
    return this.httpClient.get<any>(
      this.baseUrl + 'passwordPolicy/get',
      this.optionMain
    );
  }

  savePasswordPolicyData(data: any) {
    return this.httpClient.post<any>(
      this.baseUrl + 'passwordPolicy/save',
      data,
      this.optionMain
    );
  }

  resetPassword(username: string, oldpass: string, newpass: string) {
    let data = {
      username: username,
      oldpass: oldpass,
      newpass: newpass,
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'user/resetPassword',
      data,
      this.optionMain
    );
  }


  getAllReports() {
    let data = {}; // body empty आहे कारण list फक्त fetch करायची आहे

    return this.httpClient.post<any>(
      this.baseUrl + "report/getAllReports",
      data,
      this.optionMain,
    );
  }


  getStageWiseReport(reportId?: number | null) {
    let data = {
      REPORT_ID: reportId
    };
    return this.httpClient.post<any>(
      this.baseUrl + "report/getStageWiseReport",
      data,
      this.optionMain,
    );
  }
}
