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
  catchError,
  defaultIfEmpty,
  filter,
  map,
  take,
  timer,
} from 'rxjs';
import * as pdfjsLib from 'pdfjs-dist';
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
  surepass_token = TOKENS.SUREPASS_TOKEN || TOKENS.PAN_VERIFY_TOKEN;
  surepass_url = 'https://kyc-api.surepass.io/';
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

  /** -----------------------------------------
   * DigiLocker / Aadhaar Surepass Integration
   * ----------------------------------------- */
  private getSurepassHeaders(includeContentType = false): HttpHeaders {
    const headersConfig: { [name: string]: string } = {
      Authorization: `Bearer ${this.surepass_token}`,
    };
    if (includeContentType) {
      headersConfig['Content-Type'] = 'application/json';
    }
    return new HttpHeaders(headersConfig);
  }

  Aadhaar_GetStatus(client_id: any): Observable<any> {
    return this.httpClient.get(
      `${this.surepass_url}api/v1/digilocker/status/${client_id}`,
      { headers: this.getSurepassHeaders(true) }
    );
  }

  checkAadhaarStatus(client_id: any): Observable<any> {
    return client_id
      ? timer(0, 3000).pipe(
          take(60),
          switchMap(() =>
            this.Aadhaar_GetStatus(client_id).pipe(
              catchError(() => of({ completed: false }))
            )
          ),
          map((a: any) => !!a?.data?.completed),
          filter((a: any) => a === true),
          take(1),
          defaultIfEmpty(false),
          catchError(() => of(false))
        )
      : of(false);
  }

  /** Fetch all consented DigiLocker documents for a completed session. */
  Aadhaar_GetListDocuments(client_id: any): Observable<any> {
    return this.httpClient.get(
      `${this.surepass_url}api/v1/digilocker/list-documents/${client_id}`,
      { headers: this.getSurepassHeaders() }
    );
  }

  /** Download a specific DigiLocker document by client_id and file_id, with endpoint fallbacks. */
  Aadhaar_DownloadDocument(client_id: any, file_id: string): Observable<any> {
    const headers = this.getSurepassHeaders();
    const encodedId = encodeURIComponent(file_id);
    return this.httpClient
      .get(`${this.surepass_url}api/v1/digilocker/download-document/${client_id}/${encodedId}`, { headers })
      .pipe(
        catchError(() =>
          this.httpClient.get(
            `${this.surepass_url}api/v1/digilocker/download-document/${client_id}?file_id=${encodedId}`,
            { headers }
          )
        ),
        catchError(() =>
          this.httpClient.get(
            `${this.surepass_url}api/v1/digilocker/download-xml/${client_id}/${encodedId}`,
            { headers }
          )
        ),
        catchError(() =>
          this.httpClient.post(
            `${this.surepass_url}api/v1/digilocker/download-document`,
            { client_id, file_id },
            { headers: this.getSurepassHeaders(true) }
          )
        ),
        catchError(() =>
          this.httpClient.post(
            `${this.surepass_url}api/v1/digilocker/download-document/${client_id}`,
            { file_id },
            { headers: this.getSurepassHeaders(true) }
          )
        )
      );
  }

  /**
   * Fetch Aadhaar XML data and consented PAN document for a session.
   * When `skipStatusPoll` is true (caller already observed `completed === true`), skips re-polling status.
   */
  Aadhaar_GetDigiLockerData(client_id: any, skipStatusPoll = false): Observable<any> {
    if (!client_id) return of({ completed: false });

    const status$ = skipStatusPoll ? of(true) : this.checkAadhaarStatus(client_id);

    return status$.pipe(
      switchMap((completed: boolean) => {
        if (!completed) {
          return of({ completed: false });
        }

        return this.downloadAadhaarWithRetry(client_id).pipe(
          switchMap((aadhaar: any) =>
            this.Aadhaar_GetListDocuments(client_id).pipe(
              catchError((error) => of({ error })),
              switchMap((documents: any) => {
                const docs = this.extractDigiLockerDocuments(documents);
                const panDocument = this.findPanDocument(docs);

                if (!panDocument) {
                  return of({
                    completed: true,
                    aadhaar,
                    documents,
                    panSelected: false,
                    documentsError: !!documents?.error,
                    panDocument: null,
                    panDownload: null,
                    panXmlText: null,
                    panPdfText: null,
                    panExtraJson: null,
                  });
                }

                const fileId = panDocument.file_id || panDocument.id || panDocument.doc_id || panDocument.uri;
                if (!fileId) {
                  return of({
                    completed: true,
                    aadhaar,
                    documents,
                    panSelected: true,
                    documentsError: false,
                    panDocument,
                    panDownload: null,
                    panXmlText: null,
                    panPdfText: null,
                    panExtraJson: null,
                  });
                }

                const fileTypeHint = String(panDocument.file_type || '').toLowerCase();
                return this.Aadhaar_DownloadDocument(client_id, String(fileId)).pipe(
                  catchError((error) => of({ error })),
                  switchMap((panDownload: any) =>
                    this.resolvePanPayload(client_id, String(fileId), panDownload, fileTypeHint).pipe(
                      map((extra) => ({
                        completed: true,
                        aadhaar,
                        documents,
                        panSelected: true,
                        documentsError: false,
                        panDocument,
                        panDownload,
                        ...extra,
                      }))
                    )
                  )
                );
              })
            )
          )
        );
      }),
      catchError(() => of({ completed: false }))
    );
  }

  private downloadAadhaarWithRetry(client_id: any, attemptsLeft = 2): Observable<any> {
    const headers = this.getSurepassHeaders();
    return this.httpClient
      .get(`${this.surepass_url}api/v1/digilocker/download-aadhaar/${client_id}`, { headers })
      .pipe(
        catchError((error) => of({ error })),
        switchMap((res: any) => {
          if (res?.data?.aadhaar_xml_data || attemptsLeft <= 0) {
            return of(res);
          }
          return timer(1500).pipe(switchMap(() => this.downloadAadhaarWithRetry(client_id, attemptsLeft - 1)));
        })
      );
  }

  private resolvePanPayload(
    client_id: any,
    fileId: string,
    panDownload: any,
    fileTypeHint = ''
  ): Observable<{ panXmlText: string | null; panPdfText: string | null; panExtraJson: any; panDebugReason?: string }> {
    if (panDownload?.error) {
      const errStatus = panDownload.error?.status || panDownload.error?.status_code || 'error';
      return of({
        panXmlText: null,
        panPdfText: null,
        panExtraJson: null,
        panDebugReason: `download-document API failed (${errStatus})`,
      });
    }

    const data = panDownload?.data || panDownload || {};
    const mimeType = String(data?.mime_type || panDownload?.mime_type || fileTypeHint || '').toLowerCase();

    const base64Content =
      data?.file_content ||
      data?.pdf_base64 ||
      data?.xml_base64 ||
      data?.base64 ||
      (typeof data?.content === 'string' && !data.content.trim().startsWith('<') ? data.content : null);

    if (typeof base64Content === 'string' && base64Content.trim().length > 20) {
      const bytes = this.decodeBase64ToBytes(base64Content);
      if (bytes) {
        return from(this.parsePanBytes(bytes, mimeType));
      }
    }

    const downloadUrl =
      data?.download_url ||
      data?.file_url ||
      data?.document_url ||
      data?.pdf_url ||
      data?.xml_url ||
      data?.url ||
      panDownload?.download_url;

    if (typeof downloadUrl === 'string' && downloadUrl.trim().length > 0) {
      return this.fetchSignedPanDocument(downloadUrl).pipe(
        switchMap((buffer) => from(this.parsePanBytes(new Uint8Array(buffer), mimeType))),
        catchError((err) =>
          this.tryDownloadPanXmlFallback(client_id, fileId).pipe(
            map((fallback) => ({
              ...fallback,
              panDebugReason:
                fallback.panXmlText || fallback.panExtraJson
                  ? undefined
                  : `Could not fetch DigiLocker file URL (${err?.status || 'CORS/network error'})`,
            }))
          )
        )
      );
    }

    return of({
      panXmlText: null,
      panPdfText: null,
      panExtraJson: null,
      panDebugReason: 'No download_url or file content in download-document response',
    });
  }

  /**
   * Fetches a signed Surepass document URL via dev-server proxy first (avoids S3 CORS in ng serve),
   * then falls back to the backend proxy (for production builds), and finally direct download once.
   */
  private fetchSignedPanDocument(downloadUrl: string): Observable<ArrayBuffer> {
    const devProxyUrl = `/digilocker-fetch?url=${encodeURIComponent(downloadUrl)}`;
    const backendProxyUrl = `${this.baseUrl}aadhaar/digilocker-fetch?url=${encodeURIComponent(downloadUrl)}`;

    const isHtmlBuffer = (buffer: ArrayBuffer): boolean => {
      const head = new TextDecoder('utf-8', { fatal: false })
        .decode(new Uint8Array(buffer).slice(0, 64))
        .trim()
        .toLowerCase();
      return head.startsWith('<!doctype') || head.startsWith('<html');
    };

    const fetchViaBackendOrDirect = (): Observable<ArrayBuffer> =>
      this.httpClient
        .get(backendProxyUrl, { headers: this.httpHeaderMain, responseType: 'arraybuffer' })
        .pipe(
          switchMap((buffer) =>
            isHtmlBuffer(buffer)
              ? this.httpClient.get(downloadUrl, { responseType: 'arraybuffer' })
              : of(buffer)
          ),
          catchError(() => this.httpClient.get(downloadUrl, { responseType: 'arraybuffer' }))
        );

    return this.httpClient.get(devProxyUrl, { responseType: 'arraybuffer' }).pipe(
      catchError(() => fetchViaBackendOrDirect()),
      switchMap((buffer) => (isHtmlBuffer(buffer) ? fetchViaBackendOrDirect() : of(buffer)))
    );
  }

  private tryDownloadPanXmlFallback(
    client_id: any,
    fileId: string
  ): Observable<{ panXmlText: string | null; panPdfText: string | null; panExtraJson: any }> {
    const headers = this.getSurepassHeaders();
    return this.httpClient
      .post(
        `${this.baseUrl}aadhaar/digilocker-xml`,
        {
          client_id,
          file_id: fileId,
          authorization: `Bearer ${this.surepass_token}`,
        },
        this.optionMain
      )
      .pipe(
        catchError(() =>
          this.httpClient.get(
            `${this.surepass_url}api/v1/digilocker/download-xml/${client_id}/${encodeURIComponent(fileId)}`,
            { headers }
          )
        ),
        map((res: any) => ({
          panXmlText: typeof res === 'string' ? res : res?.data?.xml || res?.data?.xml_data || null,
          panPdfText: null,
          panExtraJson: typeof res === 'object' ? res : null,
        })),
        catchError(() => of({ panXmlText: null, panPdfText: null, panExtraJson: null }))
      );
  }

  private decodeBase64ToBytes(rawBase64: string): Uint8Array | null {
    try {
      const cleaned = rawBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
      const binary = atob(cleaned);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    } catch {
      return null;
    }
  }

  private async parsePanBytes(
    bytes: Uint8Array,
    mimeType: string
  ): Promise<{ panXmlText: string | null; panPdfText: string | null; panExtraJson: any; panDebugReason?: string }> {
    const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 64)).trim();

    if (head.startsWith('%PDF') || mimeType.includes('pdf')) {
      const pdfResult = await this.extractTextFromPdfBytes(bytes);
      return {
        panXmlText: null,
        panPdfText: pdfResult.text,
        panExtraJson: null,
        panDebugReason: pdfResult.reason,
      };
    }

    const fullText = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    const trimmed = fullText.trim();

    if (trimmed.startsWith('<') || mimeType.includes('xml')) {
      return { panXmlText: fullText, panPdfText: null, panExtraJson: null };
    }

    if (trimmed.startsWith('{') || trimmed.startsWith('[') || mimeType.includes('json')) {
      try {
        return { panXmlText: null, panPdfText: null, panExtraJson: JSON.parse(trimmed) };
      } catch {
        return { panXmlText: null, panPdfText: fullText, panExtraJson: null };
      }
    }

    return { panXmlText: null, panPdfText: fullText, panExtraJson: null };
  }

  private async extractTextFromPdfBytes(bytes: Uint8Array): Promise<{ text: string | null; reason?: string }> {
    try {
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        const win = window as any;
        pdfjsLib.GlobalWorkerOptions.workerSrc = win?.pdfWorkerSrc || '/assets/pdf.worker.min.js';
      }
      const loadingTask = pdfjsLib.getDocument({
        data: bytes,
        useSystemFonts: true,
        disableFontFace: true,
        isEvalSupported: false,
      });
      const pdf = await loadingTask.promise;
      const pageTexts: string[] = [];
      for (let pageNum = 1; pageNum <= Math.min(pdf.numPages, 3); pageNum++) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        const rows = new Map<number, { x: number; s: string }[]>();
        for (const item of content.items as any[]) {
          if (!item?.str || !String(item.str).trim()) continue;
          const y = Math.round(Number(item.transform?.[5] ?? 0) / 3);
          const row = rows.get(y) ?? [];
          row.push({ x: Number(item.transform?.[4] ?? 0), s: String(item.str) });
          rows.set(y, row);
        }
        const text = [...rows.entries()]
          .sort((a, b) => b[0] - a[0])
          .map(([, row]) => row.sort((a, b) => a.x - b.x).map((r) => r.s).join(' '))
          .join('\n')
          .trim();
        if (text) {
          pageTexts.push(text);
        }
      }
      await loadingTask.destroy().catch(() => undefined);
      const combined = pageTexts.join('\n').trim();
      if (combined) return { text: combined };
      return { text: null, reason: 'PAN PDF has no selectable text layer (image-only PDF)' };
    } catch (err: any) {
      console.warn('PDF text extraction via pdfjs-dist failed:', err);
      return {
        text: null,
        reason: `PDF reader failed (${err?.message || 'worker/parse error'})`,
      };
    }
  }

  private extractDigiLockerDocuments(response: any): any[] {
    if (!response || response.error) return [];
    const candidates = [
      response?.data?.documents,
      response?.data?.issued_documents,
      response?.data?.files,
      response?.documents,
      response?.issued_documents,
      response?.data,
    ];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate;
      }
    }
    return [];
  }

  private findPanDocument(documents: any[]): any {
    if (!Array.isArray(documents)) return null;
    const exactPancr = documents.find((doc: any) => String(doc?.doc_type || '').toUpperCase() === 'PANCR');
    if (exactPancr) return exactPancr;
    return (
      documents.find((doc: any) => {
        const docType = String(doc?.doc_type || doc?.doctype || doc?.document_type || doc?.type || '').toUpperCase();
        const name = String(doc?.name || doc?.document_name || doc?.description || '').toUpperCase();
        const uri = String(doc?.uri || doc?.file_id || '').toUpperCase();
        return (
          docType === 'PANCR' ||
          docType === 'PAN' ||
          docType.includes('PAN') ||
          name.includes('PAN CARD') ||
          name.includes('PAN VERIFICATION') ||
          /\bPAN\b/.test(name) ||
          uri.includes('PANCR') ||
          uri.includes('INCOMETAX.PAN')
        );
      }) || null
    );
  }

  verifyAadhaar(data: any): Observable<any> {
    return this.httpClient.post(
      `${this.surepass_url}api/v1/digilocker/initialize`,
      { data: data },
      { headers: this.getSurepassHeaders(true) }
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
            'MARITAL_STATUS', 'FATHER_OR_SPOUSE', 'TYPE_OF_DISABILITY', 'CONSTITUTION',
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

  getForgotPasswordStatus(): Observable<any> {
    return this.httpClient.get<any>(
      this.baseUrl + 'user/get-forgot-password-status',
      this.optionMain
    );
  }

  forgotPasswordSendOtp(identifier: string): Observable<any> {
    return this.httpClient.post<any>(
      this.baseUrl + 'user/forgot-password/send-otp',
      { identifier },
      this.optionMain
    );
  }

  forgotPasswordVerifyOtp(identifier: string, otp: string): Observable<any> {
    return this.httpClient.post<any>(
      this.baseUrl + 'user/forgot-password/verify-otp',
      { identifier, OTP: otp },
      this.optionMain
    );
  }

  forgotPasswordReset(
    username: string,
    resetToken: string,
    newPassword: string
  ): Observable<any> {
    return this.httpClient.post<any>(
      this.baseUrl + 'user/forgot-password/reset',
      {
        USER_NAME: username,
        RESET_TOKEN: resetToken,
        NEW_PASSWORD: newPassword,
      },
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

  createAddressMaster(data: any): Observable<any> {
    const payload = {
      ...data,
      USER_ID: Number(sessionStorage.getItem('USER_ID')),
      ROLE_ID: Number(sessionStorage.getItem('ROLE_ID')),
    };
    return this.httpClient.post<any>(
      this.baseUrl + 'addressMaster/create',
      payload,
      this.optionMain
    );
  }
}
