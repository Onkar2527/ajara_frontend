import { ApiService } from "../service/api.service";
import { PanMeta } from "./pan-meta";
import { NzNotificationService } from 'ng-zorro-antd/notification'
import { ReplaySubject, Subject } from "rxjs";

export class Aadhaar_History {
  ID?: number;
  AADHAAR_NUMBER: string = '';
  ADDRESS_ID: any;
  DOB: string = '';
  APPLICANT_FULL_NAME: string = '';
  GENDER: string = '';
  PROFILE_IMAGE: string = '';
  APPLICANT_ID?: number;
  APPLICANT_NO?: number;
  IS_VERIFIED: boolean = false;
}

export class Aadhaar_Address_History {
  ID?: number;
  COUNTRY: string = '';
  STATE: string = '';
  DISTRICT: string = '';
  SUB_DISTRICT: string = '';
  VTC: string = '';
  STREET: string = '';
  LOC: string = '';
  PO: string = '';
  LANDMARK: string = '';
  HOUSE: string = '';
  ZIPCODE: string = '';
}

export class Pan_History {
  ID!: number;
  APPLICANT_FULL_NAME: string = '';
  APPLICANT_NO!: number;
  APPLICANT_ID!: number;
  PAN_NUMBER: string = '';
  IS_VERIFIED: boolean = false;
  CATEGORY: string = '';
}

class Aadhaar_Data {
  dob: string = '';
  full_name: string = '';
  gender: string = '';
  address: AadhaarAddress = new AadhaarAddress();
  profile_image: string = '';
  age!: number;
  aadhaar_no: string = '';
}

class AadhaarAddress {
  dist: string = '';
  house: string = '';
  country: string = '';
  subdist: string = '';
  vtc: string = '';
  po: string = '';
  state: string = '';
  street: string = '';
  loc: string = '';
}

export class AadhaarMeta {
  prefill_options = {
    id_number: '',
  };
  expiry_minutes = 10;
  send_sms = false;
  send_email = false;
  verify_phone = false;
  verify_email = false;
  signup_flow = true;
  redirect_url = 'https://google.com/';
  state = 'test';
  client_id: any = '';
  url?: string;
  id_number: string = '';
  otp_sent?: boolean;
  if_number?: boolean;
  otp: string = '';
}

export class CommonData {
  aadhaar_no: string = '';
  address: string = '';
  age !: number;
  dob: string = '';
  full_name: string = '';
  gender: string = ' ';
  profile_image: string = '';
}

export class Voter_History {
  // "relation_type": "F",
  //   "gender": "M",
  //   "age": "29",
  //   "epic_no": "NLN2089555",
  //   "client_id": "bkpkzGyssQ",
  //   "dob": "1990-08-31",
  //   "relation_name": "KALEEN BHAIYA",
  //   "name": "MUNNA BHAIYA",
  //   "area": "Mirzapur",
  //   "state": "Uttar Pradesh",
  //   "house_no": "Tripathi Haveli"

  ID?: number;
  CLIENT_ID: string = '';
  EPIC_NO: string = '';
  NAME: string = '';
  RELATION_TYPE: string = '';
  RELATION_NAME: string = '';
  GENDER: string = '';
  DOB: string = '';
  AGE?: number;
  HOUSE_NO: string = '';
  AREA: string = '';
  STATE: string = '';
  IS_VERIFIED: boolean = false;
}

export class License_History {
  // "client_id": "license_xlutVlByrhrvycjWGupg",
  // "license_number": "DL-1020151234509",
  // "state": "DL",
  // "name": "JOHNY SINGH",
  // "permanent_address": "VPO JOHN KLN DISTT DELHI",
  // "permanent_zip": "110088",
  // "temporary_address": "VPO JOHN KLN DISTT DELHI",
  // "temporary_zip": "110088",
  // "citizenship": "IND",
  // "ola_name": "RTA,DELHI",
  // "ola_code": "DL07",
  // "gender": "M",
  // "father_or_husband_name": "JOHN SINGH",
  // "dob": "1979-05-01",
  // "doe": "2029-04-30",
  // "transport_doe": "1900-01-01",
  // "doi": "2015-06-25",
  // "transport_doi": "1900-01-01",
  // "profile_image": "",
  // "has_image": true,
  // "blood_group": "A+",
  // "vehicle_classes": [
  //   "LMV   ",
  //   "MCWG  "
  // ],
  // "less_info": false,
  // "additional_check": [],
  // "initial_doi": "2015-06-25"

  ID?: number;
  CLIENT_ID: string = '';
  LICENSE_NUMBER: string = '';
  NAME: string = '';
  FATHER_OR_HUSBAND_NAME: string = '';
  GENDER: string = '';
  CITIZENSHIP: string = '';
  DOB: string = '';
  BLOOD_GROUP: string = '';

  PROFILE_IMAGE: string = '';
  PERMANENT_ADDRESS: string = '';
  PERMANENT_ZIP: string = '';
  TEMPORARY_ADDRESS: string = '';
  TEMPORARY_ZIP: string = '';
  STATE: string = '';

  OLA_NAME: string = '';
  OLA_CODE: string = '';

  INITIAL_DOI: string = '';
  DOI: string = '';
  DOE: string = '';
  TRANSPORT_DOI: string = '';
  TRANSPORT_DOE: string = '';

  VEHICLE_CLASSES: string = '';

  IS_VERIFIED: boolean = false;

}

export class Aadhaar {
  subject = new Subject();
  otpSubject = new Subject();
  constructor(private api: ApiService, private message: NzNotificationService) { }
  isok = false
  showOtp = false;

  showAadhaar: boolean = false;
  showPan: boolean = false;
  showDrivingLicense: boolean = false
  showVoterId: boolean = false
  showPassport: boolean = false

  meta: AadhaarMeta = new AadhaarMeta();
  data: Aadhaar_Data = new Aadhaar_Data();
  meta1: PanMeta = new PanMeta();
  common: CommonData = new CommonData();

  aadhar_history: Aadhaar_History = new Aadhaar_History();
  aadhar_address: Aadhaar_Address_History = new Aadhaar_Address_History();
  pan_history: Pan_History = new Pan_History();

  voter_history: Voter_History = new Voter_History();

  license_history: License_History = new License_History();

  verfication_window_open: boolean = false;
  panSelectionMissing: boolean = false;

  initializeAadhaarVerification() {
    const otpSubject = new ReplaySubject<any>(1);
    this.otpSubject = otpSubject;
    const cleanAadhaar = (this.aadhar_history.AADHAAR_NUMBER || '').replace(/\s+/g, '');
    this.meta.prefill_options.id_number = cleanAadhaar;
    this.meta.client_id = null;
    this.meta.url = undefined;
    this.isok = false;
    this.showAadhaar = false;
    this.showOtp = false;
    this.aadhar_history.IS_VERIFIED = false;
    this.panSelectionMissing = false;

    const initPayload: any = {
      expiry_minutes: this.meta.expiry_minutes,
      send_sms: this.meta.send_sms,
      send_email: this.meta.send_email,
      verify_phone: this.meta.verify_phone,
      verify_email: this.meta.verify_email,
      signup_flow: this.meta.signup_flow,
      state: this.meta.state,
    };
    if (cleanAadhaar) {
      initPayload.prefill_options = { id_number: cleanAadhaar };
    }

    this.api.verifyAadhaar(initPayload).subscribe({
      next: (n: any) => {
        if (n.status_code == 200) {
          const e = n.data;
          this.meta.client_id = e.client_id;
          this.meta.url = e.url;
          this.message.success('Initialized Request', 'The digilocker verification window will open shortly.');
          otpSubject.next(true);
        } else {
          this.message.error('Network Error❗', 'Please try again after sometimes');
          otpSubject.next(false);
        }
        otpSubject.complete();
      },
      error: (n: any) => {
        this.OVD_ERROR(n?.error?.message || 'Failed to initialize DigiLocker verification');
        otpSubject.error(n);
      }
    });

    return otpSubject;
  }

  getDigiLockerData(skipStatusPoll = false): Subject<any> {
    const resultSubject = new ReplaySubject<any>(1);
    this.subject = resultSubject;

    this.api.Aadhaar_GetDigiLockerData(this.meta.client_id, skipStatusPoll).subscribe({
      next: (bundle: any) => {
        const aadhaarXml = bundle.aadhaar?.data?.aadhaar_xml_data;
        let aadhaarVerified = false;

        if (aadhaarXml) {
          this.aadhar_history.DOB = aadhaarXml.dob;
          this.aadhar_history.APPLICANT_FULL_NAME = aadhaarXml.full_name;
          this.aadhar_history.GENDER = this.getGender(aadhaarXml.gender);
          if (aadhaarXml.profile_image) {
            this.aadhar_history.PROFILE_IMAGE = this.formatBase64Image(aadhaarXml.profile_image);
          }
          this.aadhar_history.IS_VERIFIED = true;

          this.aadhar_address.DISTRICT = aadhaarXml.address?.dist || '';
          this.aadhar_address.HOUSE = aadhaarXml.address?.house || '';
          this.aadhar_address.COUNTRY = aadhaarXml.address?.country || '';
          this.aadhar_address.SUB_DISTRICT = aadhaarXml.address?.subdist || '';
          this.aadhar_address.VTC = aadhaarXml.address?.vtc || '';
          this.aadhar_address.PO = aadhaarXml.address?.po || '';
          this.aadhar_address.STATE = aadhaarXml.address?.state || '';
          this.aadhar_address.STREET = aadhaarXml.address?.street || '';
          this.aadhar_address.LOC = aadhaarXml.address?.loc || '';

          this.message.success('Information fetched successfully', '');
          this.MakeHistory();
          this.showAadhaar = true;
          aadhaarVerified = true;
        } else {
          this.showAadhaar = false;
          this.aadhar_history.IS_VERIFIED = false;
          const docs: any[] = Array.isArray(bundle?.documents?.data?.documents) ? bundle.documents.data.documents : [];
          const hasAadhaarDoc = docs.some((d: any) => /ADHAR|AADHAAR/i.test(String(d?.doc_type || d?.name || '')));
          if (!bundle.documentsError && docs.length > 0 && !hasAadhaarDoc) {
            this.message.error('Please select Aadhaar', 'Aadhaar was not selected in DigiLocker. Please select both Aadhaar and PAN.');
          } else {
            const errMsg = bundle?.aadhaar?.error?.error?.message || bundle?.aadhaar?.message || '';
            this.message.error(
              'Aadhaar Details Unavailable',
              errMsg ? `Could not read Aadhaar from DigiLocker (${errMsg}).` : 'Could not read Aadhaar XML from DigiLocker. Please try again.'
            );
          }
        }

        this.processDigiLockerPan(bundle);

        resultSubject.next(aadhaarVerified);
        resultSubject.complete();
      },
      error: (n: any) => {
        this.showAadhaar = false;
        this.OVD_ERROR(n?.error?.message || 'Failed to fetch DigiLocker data');
        resultSubject.error(n);
      }
    });

    return resultSubject;
  }

  private processDigiLockerPan(bundle: any) {
    if (!bundle.panSelected) {
      this.showPan = false;
      this.pan_history.IS_VERIFIED = false;

      if (bundle.documentsError) {
        this.panSelectionMissing = false;
        this.message.warning(
          'Unable to fetch PAN from DigiLocker',
          'Could not read DigiLocker documents list. Please verify PAN separately if needed.'
        );
      } else {
        this.panSelectionMissing = true;
        this.message.error(
          'Please select PAN',
          'PAN was not selected in DigiLocker. Please select PAN during DigiLocker verification.'
        );
      }
      return;
    }

    this.panSelectionMissing = false;
    const { panNumber, fullName, category } = this.extractPanFromDigiLocker(bundle);
    const resolvedPan = panNumber || (this.pan_history.PAN_NUMBER || '').trim().toUpperCase();
    const resolvedName = fullName || this.aadhar_history.APPLICANT_FULL_NAME || '';

    if (!resolvedPan) {
      const reason = bundle?.panDebugReason ? ` (${bundle.panDebugReason})` : '';
      console.warn('DigiLocker PAN extraction failed:', {
        reason: bundle?.panDebugReason || null,
        panDocument: bundle?.panDocument || null,
        panDownloadError: bundle?.panDownload?.error?.status || bundle?.panDownload?.error || null,
        hasXml: !!bundle?.panXmlText,
        pdfTextLength: typeof bundle?.panPdfText === 'string' ? bundle.panPdfText.length : 0,
        hasExtraJson: !!bundle?.panExtraJson,
      });
      this.showPan = false;
      this.pan_history.IS_VERIFIED = false;
      this.message.warning(
        'PAN Details Unavailable',
        `PAN was selected in DigiLocker, but PAN number could not be extracted${reason}. Please enter PAN and click Verify.`
      );
      return;
    }

    this.pan_history.PAN_NUMBER = resolvedPan;
    this.pan_history.APPLICANT_FULL_NAME = resolvedName;
    this.pan_history.IS_VERIFIED = true;
    this.pan_history.CATEGORY = category || this.pan_history.CATEGORY || (resolvedPan.charAt(3) === 'P' ? 'person' : '');
    this.meta1.id_number = resolvedPan;
    this.meta1.full_name = resolvedName;
    this.showPan = true;
    this.isok = true;
    this.message.success('PAN Verified', `Name on PAN : ${resolvedName || resolvedPan}`);
  }

  private extractPanFromDigiLocker(bundle: any): { panNumber: string; fullName: string; category: string } {
    const panRegex = /\b([A-Z]{5}[0-9]{4}[A-Z])\b/i;
    const downloadData = bundle?.panDownload?.data || bundle?.panDownload || {};
    const extraData = bundle?.panExtraJson?.data || bundle?.panExtraJson || {};
    const candidates = [
      downloadData,
      downloadData?.metadata,
      downloadData?.document_details,
      downloadData?.parsed_details,
      downloadData?.pan_xml_data,
      downloadData?.pan_data,
      downloadData?.certificate_data,
      downloadData?.user_details,
      extraData,
      extraData?.metadata,
      extraData?.document_details,
      extraData?.parsed_details,
      extraData?.pan_xml_data,
      extraData?.pan_data,
      bundle?.panDocument,
      bundle?.panDocument?.metadata,
    ].filter(Boolean);

    let panNumber = '';
    let fullName = '';
    let category = '';

    for (const obj of candidates) {
      if (!panNumber) {
        const rawPan = obj.pan_number || obj.pan || obj.pan_no || obj.id_number || obj.PAN || '';
        const match = String(rawPan).toUpperCase().match(panRegex);
        if (match) {
          panNumber = match[1];
        }
      }
      if (!fullName) {
        fullName = String(obj.full_name || obj.holder_name || obj.pan_name || obj.cname || '').trim();
        if (!fullName && obj !== bundle?.panDocument && obj.name && !/pan\s*(card|verification)/i.test(String(obj.name))) {
          fullName = String(obj.name).trim();
        }
      }
      if (!category && obj.category) {
        category = String(obj.category).trim();
      }
    }

    const xmlCandidates = [
      bundle?.panXmlText,
      downloadData?.xml,
      downloadData?.xml_data,
      extraData?.xml,
      extraData?.xml_data,
      typeof downloadData?.content === 'string' && downloadData.content.includes('<') ? downloadData.content : null,
    ].filter((x): x is string => typeof x === 'string' && x.trim().length > 0);

    for (const xml of xmlCandidates) {
      if (!panNumber) {
        const panMatch = xml.toUpperCase().match(panRegex);
        if (panMatch) {
          panNumber = panMatch[1];
        }
      }
      if (!fullName) {
        fullName = this.extractNameFromPanXml(xml);
      }
    }

    if (typeof bundle?.panPdfText === 'string' && bundle.panPdfText.trim().length > 0) {
      const parsedPdf = this.parsePanText(bundle.panPdfText);
      if (parsedPdf) {
        if (!panNumber) panNumber = parsedPdf.panNumber;
        if (!fullName && parsedPdf.name) fullName = parsedPdf.name;
      } else if (!panNumber) {
        const pdfPanMatch = bundle.panPdfText.toUpperCase().match(panRegex);
        if (pdfPanMatch) {
          panNumber = pdfPanMatch[1];
        }
      }
      if (!fullName) {
        const pdfNameMatch = bundle.panPdfText.match(
          /(?:Holder\s*Name|Full\s*Name|Name)\s*[:\-]?\s*([A-Za-z][A-Za-z\s.]{2,60}?)(?=\s+(?:Date\s*of\s*Birth|DOB|Father|Gender|Permanent\s*Account|PAN|Status|Verified)\b|$)/i
        );
        if (pdfNameMatch) {
          fullName = pdfNameMatch[1].trim();
        }
      }
    }

    if (!panNumber) {
      panNumber = this.scanObjectForPan(bundle?.panDownload) || this.scanObjectForPan(bundle?.panDocument) || '';
    }

    if (!fullName) {
      fullName = String(bundle?.documents?.data?.user_details?.name || '').trim();
    }

    return { panNumber, fullName, category };
  }

  private parsePanText(text: string): { panNumber: string; name: string } | null {
    const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
    const holderTypes = 'PCHFATBLJGKE';
    const headerWords = new Set([
      'INCOME', 'TAX', 'DEPARTMENT', 'GOVT', 'GOVERNMENT', 'INDIA', 'PERMANENT', 'ACCOUNT', 'NUMBER', 'CARD',
      'SIGNATURE', 'DATE', 'BIRTH', 'FATHER', 'MOTHER', 'MALE', 'FEMALE', 'DOB', 'GENDER', 'HOLDER', 'VERIFIED',
      'DIGITALLY', 'SIGNED', 'DIGILOCKER', 'ISSUED', 'STATUS', 'ACTIVE', 'NAME',
      // PDF internal keywords (guard against binary/raw PDF streams)
      'ENCODING', 'WINANSIENCODING', 'MACROMANENCODING', 'BASEFONT', 'SUBTYPE', 'FONT', 'FONTNAME',
      'FONTDESCRIPTOR', 'FLATEDECODE', 'FILTER', 'LENGTH', 'STREAM', 'ENDSTREAM', 'ENDOBJ', 'OBJ',
      'CATALOG', 'PAGES', 'MEDIABOX', 'RESOURCES', 'PROCSET', 'XOBJECT', 'COLORSPACE', 'DEVICERGB',
      'DEVICEGRAY', 'HELVETICA', 'COURIER', 'TIMES', 'TOUNICODE', 'IDENTITY',
    ]);

    const upper = text.toUpperCase();
    let panNumber = '';

    for (const raw of upper.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g) ?? []) {
      if (panPattern.test(raw) && holderTypes.includes(raw[3])) {
        panNumber = raw;
        break;
      }
    }

    if (!panNumber) {
      for (const line of upper.split(/\r?\n/)) {
        const compact = line.replace(/[\s.:-]+/g, '');
        const match = compact.match(/([A-Z]{5}[0-9]{4}[A-Z])/);
        if (match && holderTypes.includes(match[1][3])) {
          panNumber = match[1];
          break;
        }
      }
    }

    if (!panNumber) return null;

    const cleanPersonName = (line: string): string => {
      const ascii = line.replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim();
      const tokens = ascii.replace(/[^A-Za-z .'-]/g, ' ').split(/\s+/).filter(Boolean);
      if (!tokens.length) return '';
      const candidate = tokens.join(' ').replace(/\s+/g, ' ').trim();
      if (!/^[A-Za-z][A-Za-z .'-]{2,}$/.test(candidate)) return '';
      const words = candidate.toUpperCase().split(/[^A-Z]+/).filter(Boolean);
      if (!words.length || words.some((w) => headerWords.has(w))) return '';
      return candidate.toUpperCase();
    };

    const ls = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    let name = '';
    const nameIdx = ls.findIndex((l) => /\bNAME\b/i.test(l) && !/\b(FATHER|MOTHER|PARENT)/i.test(l));
    if (nameIdx >= 0) {
      const sameLine = cleanPersonName(ls[nameIdx].replace(/^.*\bNAME\b[\s:/.-]*/i, ''));
      if (sameLine) {
        name = sameLine;
      } else {
        for (const nextLine of ls.slice(nameIdx + 1, nameIdx + 4)) {
          if (/\b(FATHER|MOTHER|PARENT|DATE|DOB|GENDER|SIGNATURE)\b/i.test(nextLine)) break;
          const v = cleanPersonName(nextLine);
          if (v) {
            name = v;
            break;
          }
        }
      }
    }

    if (!name) {
      const panLine = ls.findIndex((l) => l.toUpperCase().replace(/\s/g, '').includes(panNumber));
      const after = ls.slice(panLine >= 0 ? panLine + 1 : 0).map(cleanPersonName).filter(Boolean);
      const before = (panLine > 0 ? ls.slice(0, panLine) : []).map(cleanPersonName).filter(Boolean);
      const pool = after.length ? after : before;
      if (pool[0]) name = pool[0];
    }

    return { panNumber, name };
  }

  private scanObjectForPan(obj: any, depth = 0): string {
    if (!obj || depth > 4) return '';
    const panRegex = /\b([A-Z]{5}[0-9]{4}[A-Z])\b/i;
    const ignoredKeys = new Set(['download_url', 'file_url', 'document_url', 'pdf_url', 'xml_url', 'url', 'content', 'file_content', 'base64', 'pdf_base64', 'xml_base64']);

    if (typeof obj === 'string') {
      const match = obj.toUpperCase().match(panRegex);
      return match ? match[1] : '';
    }

    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = this.scanObjectForPan(item, depth + 1);
        if (found) return found;
      }
      return '';
    }

    if (typeof obj === 'object') {
      for (const key of Object.keys(obj)) {
        if (ignoredKeys.has(key.toLowerCase())) continue;
        const found = this.scanObjectForPan(obj[key], depth + 1);
        if (found) return found;
      }
    }

    return '';
  }

  private extractNameFromPanXml(xml: string): string {
    try {
      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      const elements = Array.from(doc.getElementsByTagName('*'));
      for (const el of elements) {
        const attrName = el.getAttribute('name') || el.getAttribute('full_name') || el.getAttribute('PName');
        if (attrName && attrName.trim()) {
          return attrName.trim();
        }
        const tag = el.tagName.toLowerCase();
        if ((tag === 'pname' || tag === 'fullname' || tag === 'full_name' || tag === 'name') && el.textContent?.trim()) {
          return el.textContent.trim();
        }
      }
    } catch {
      // Fallback regex if XML parsing fails
    }

    const attrMatch = xml.match(/(?:name|full_name|PName)="([^"]+)"/i);
    if (attrMatch) return attrMatch[1].trim();
    const tagMatch = xml.match(/<(?:PName|FullName|full_name|Name)>([^<]+)<\/(?:PName|FullName|full_name|Name)>/i);
    return tagMatch ? tagMatch[1].trim() : '';
  }

  getOTP() {
    this.meta.id_number = this.aadhar_history.AADHAAR_NUMBER;
    this.api.Aadhaar_GetOTP(this.meta)
      .subscribe({
        next: (res) => {
          if (res['code'] == 200 || res['code'] == "200") {
            const RequestedData = res['data'] ? (res['data']['result'] || res['data']) : {};
            this.meta.client_id = RequestedData["client_id"] || RequestedData["request_id"] || res['data']?.["client_id"] || res['data']?.["request_id"] || '';
            this.meta.otp_sent = true;
            this.message.success('OTP sent!', 'The unique otp has been sent to user\'s registered mobile number');
            this.showOtp = true;
            this.otpSubject.next(true);
          }
          else {
            this.message.error('Network Error❗', res['message'] || 'Please try again after sometimes');
            this.showOtp = false;
            this.otpSubject.next(res);
          }
        },
        error: (err) => {
          this.OVD_ERROR(err?.error?.message || err?.message || 'Failed to send OTP');
          this.showOtp = false;
          this.otpSubject.error(err);
        }
      });

    return this.otpSubject;
  }

  getData() {
    this.subject = new Subject();
    if (!this.meta.otp) {
      this.message.error('Please enter OTP first', '');
      setTimeout(() => this.subject.next(false), 0);
      return this.subject;
    }
    if (!this.meta.client_id) {
      this.message.error('Session Expired or Client ID missing', 'Please click Get OTP again.');
      setTimeout(() => this.subject.next(false), 0);
      return this.subject;
    }

    this.api.Aadhaar_GetData(this.meta)
      .subscribe({
        next: (res) => {
          if (res['code'] == "200" || res['code'] == 200) {
            const resData = res['data'] || {};
            this.aadhar_history.DOB = resData['dob'] || '';
            this.aadhar_history.APPLICANT_FULL_NAME = resData['full_name'] || '';
            this.aadhar_history.GENDER = this.getGender(resData['gender']);
            if (resData['profile_image']) {
              this.aadhar_history.PROFILE_IMAGE = this.formatBase64Image(resData['profile_image']);
            }

            this.aadhar_history.IS_VERIFIED = true;

            if (resData['address']) {
              this.aadhar_address.DISTRICT = resData['address']['dist'] || '';
              this.aadhar_address.HOUSE = resData['address']['house'] || '';
              this.aadhar_address.COUNTRY = resData['address']['country'] || '';
              this.aadhar_address.SUB_DISTRICT = resData['address']['subdist'] || '';
              this.aadhar_address.VTC = resData['address']['vtc'] || '';
              this.aadhar_address.PO = resData['address']['po'] || '';
              this.aadhar_address.STATE = resData['address']['state'] || '';
              this.aadhar_address.STREET = resData['address']['street'] || '';
              this.aadhar_address.LOC = resData['address']['loc'] || '';
            }

            this.message.success('Information fetched successfully', '');
            this.subject.next(true);
          }
          else {
            this.showAadhaar = false;
            const errMsg = res['data']?.['error'] || res['message'] || 'Verification Failed';
            this.message.error('Failed', errMsg);
            this.subject.next(res);
          }
        },
        error: (err) => {
          this.showAadhaar = false;
          this.subject.error(err);
          this.OVD_ERROR(err?.error?.data?.error || err?.error?.message || err?.message || 'Verification Failed');
        }
      });
    return this.subject;
  }

  MakeHistory() {
    this.showAadhaar = true;
    this.common.aadhaar_no = this.aadhar_history.AADHAAR_NUMBER;
    this.common.full_name = this.aadhar_history.APPLICANT_FULL_NAME;
    this.common.age = this.FindAge(this.aadhar_history.DOB);
    this.common.dob = this.aadhar_history.DOB;
    this.common.profile_image = this.formatBase64Image(this.aadhar_history.PROFILE_IMAGE);
    this.common.gender = this.aadhar_history.GENDER;
    this.common.address = `${this.aadhar_address.VTC}, ${this.aadhar_address.STREET}, ${this.aadhar_address.LOC}, ${this.aadhar_address.DISTRICT}
      , ${this.aadhar_address.STATE}, ${this.aadhar_address.COUNTRY}`

  }

  verifyPan() {
    let panverify = new Subject();
    this.meta1.id_number = this.pan_history.PAN_NUMBER;
    this.api.Pan_Verify(this.meta1)
      .subscribe({
        next: (res) => {
          if (res['status_code'] == 200) {
            this.meta1.full_name = res['data']['full_name'];
            this.pan_history.APPLICANT_FULL_NAME = res['data']['full_name'];
            this.pan_history.IS_VERIFIED = true;
            this.pan_history.PAN_NUMBER = res['data']['pan_number'];
            this.pan_history.CATEGORY = res['data']['category'];
            // console.log(res['data']);category
            // console.log(this.meta1.full_name);
            this.isok = true;
            this.showPan = true;
            panverify.next(true);
            this.message.success('PAN Verified', `Name on PAN : ${this.meta1.full_name}`);
          }
          else {
            this.showPan = false;
            this.pan_history.IS_VERIFIED = false;
            this.message.error('PAN Verification Failed', 'Entered Pan Number is not Valid');
            panverify.next(res);
          }
        },
        error: (err) => {
          this.showPan = false;
          this.pan_history.IS_VERIFIED = false;
          console.log("PAN Error", err)
          // this.message.error('PAN Verification Failed', 'Please try again after sometimes');
          const errMsg = err?.error?.message || err?.message || 'PAN Verification Failed';
          this.OVD_ERROR(errMsg);
          panverify.error(err);
        }
      });
    return panverify;
  }

  verifyVoterID() {
    let voter = new Subject();

    this.api.getVoterIDData(this.voter_history.EPIC_NO).subscribe({
      next: (res) => {
        if (res['status_code'] == 200) {
          this.voter_history.CLIENT_ID = res.data["client_id"];
          this.voter_history.EPIC_NO = res.data["epic_no"];
          this.voter_history.NAME = res.data["name"];
          this.voter_history.RELATION_TYPE = res.data["relation_type"];
          this.voter_history.RELATION_NAME = res.data["relation_name"];
          this.voter_history.GENDER = this.getGender(res.data["gender"]);
          this.voter_history.DOB = res.data["dob"];
          this.voter_history.AGE = Number(res.data["age"]);
          this.voter_history.HOUSE_NO = res.data["house_no"];
          this.voter_history.AREA = res.data["area"];
          this.voter_history.STATE = res.data["state"];

          this.voter_history.IS_VERIFIED = true;
          voter.next(true);
          this.message.success("Voter ID Verified", `Name on Voter ID : ${this.voter_history.NAME}`)
        }
        else {
          this.voter_history.IS_VERIFIED = false;
          this.message.error('Voter ID Verification Failed', 'Entered Voter ID is not Valid');
          voter.next(res);
        }
      },
      error: (err) => {
        this.voter_history.IS_VERIFIED = false;
        // this.message.error('Voter ID Verification Failed', 'Please try again after sometimes');
        this.OVD_ERROR(err.error.message);
        voter.error(err);
      }
    });
    return voter;
  }

  getLicenseData() {
    let license = new Subject();

    this.api.getLicenseData(this.license_history.LICENSE_NUMBER, this.license_history.DOB).subscribe({
      next: (res) => {
        if (res['status_code'] == 200) {

          this.license_history.CLIENT_ID = res.data["client_id"];
          this.license_history.LICENSE_NUMBER = res.data["license_number"];
          this.license_history.NAME = res.data["name"];
          this.license_history.FATHER_OR_HUSBAND_NAME = res.data["father_or_husband_name"];
          this.license_history.GENDER = this.getGender(res.data["gender"]);
          this.license_history.CITIZENSHIP = res.data["citizenship"];
          this.license_history.DOB = res.data["dob"];
          this.license_history.BLOOD_GROUP = res.data["blood_group"];
          this.license_history.PROFILE_IMAGE = res.data["profile_image"];
          this.license_history.PERMANENT_ADDRESS = res.data["permanent_address"];
          this.license_history.PERMANENT_ZIP = res.data["permanent_zip"];
          this.license_history.TEMPORARY_ADDRESS = res.data["temporary_address"];
          this.license_history.TEMPORARY_ZIP = res.data["temporary_zip"];
          this.license_history.STATE = res.data["state"];
          this.license_history.OLA_NAME = res.data["ola_name"];
          this.license_history.OLA_CODE = res.data["ola_code"];
          this.license_history.INITIAL_DOI = res.data["initial_doi"];
          this.license_history.DOI = res.data["doi"];
          this.license_history.DOE = res.data["doe"];
          this.license_history.TRANSPORT_DOI = res.data["transport_doi"];
          this.license_history.TRANSPORT_DOE = res.data["transport_doe"];
          this.license_history.VEHICLE_CLASSES = res.data["vehicle_classes"] ? JSON.stringify(res.data["vehicle_classes"]) : '[]';

          this.license_history.IS_VERIFIED = true;
          license.next(true);
          this.message.success("License Verified", `Name on License : ${this.license_history.NAME}`)
        }
        else {
          this.license_history.IS_VERIFIED = false;
          this.message.error('License Verification Failed', 'Please try again after sometimes');
          license.next(res)
        }
      },
      error: (err) => {
        this.license_history.IS_VERIFIED = false;
        console.log("license error", err)
        // this.message.error('License Verification Failed', 'Please try again after sometimes');
        this.OVD_ERROR(err.error.message);
        license.error(err);
      }
    });
    return license;
  }

  private getGender(genderCode: string): string {
    if (genderCode == 'M') {
      return 'Male';
    }
    else if (genderCode == 'F') {
      return 'Female'
    }
    else {
      return 'Other'
    }
  }

  private FindAge(Age: string): number {
    if (!Age) return 0;
    const formatted = this.formatDate(Age);
    const parts = formatted.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
      const currentYear = new Date().getFullYear();
      if (year > 1900 && year <= currentYear && month >= 1 && month <= 12) {
        const today = new Date();
        let age = today.getFullYear() - year;
        const mDiff = (today.getMonth() + 1) - month;
        if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
          age--;
        }
        return age >= 0 ? age : 0;
      }
    }
    return 0;
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    dateStr = dateStr.trim().split(' ')[0].split('T')[0].replace(/[-.]/g, '/');
    const parts = dateStr.split('/').filter(p => p.length > 0);
    if (parts.length === 3) {
      let [p1, p2, p3] = parts;
      if (p1.length === 4) {
        return `${p3.padStart(2, '0')}/${p2.padStart(2, '0')}/${p1}`;
      }
      if (p3.length >= 4) {
        return `${p1.padStart(2, '0')}/${p2.padStart(2, '0')}/${p3.slice(0, 4)}`;
      }
    }
    return dateStr;
  }

  private SplitAadhaarNo(no: string): string {
    if (no != undefined || no != '') {
      return `${no.charAt(0)}${no.charAt(1)}${no.charAt(2)}${no.charAt(3)} ${no.charAt(4)}${no.charAt(5)}${no.charAt(6)}${no.charAt(7)} ${no.charAt(8)}${no.charAt(9)}${no.charAt(10)}${no.charAt(11)}`
    }
    else {
      console.error('no is undefined or empty in (func : SplitAadhaarNo, class : Aadhaar, comp : adharkyc)');
      return '';
    }

  }

  public formatBase64Image(img: string): string {
    if (!img) return '';
    let str = img.trim();

    while (str.indexOf('data:image') !== str.lastIndexOf('data:image')) {
      const secondIndex = str.indexOf('data:image', str.indexOf('data:image') + 1);
      str = str.substring(secondIndex);
    }

    if (!str.startsWith('data:image')) {
      str = 'data:image/png;base64,' + str;
    }

    return str;
  }

  private OVD_ERROR(message: string) {
    this.message.error(message, '');
  }

}
