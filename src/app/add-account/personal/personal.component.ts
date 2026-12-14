import { Component, Input, OnInit, ViewChildren, QueryList } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, lastValueFrom } from 'rxjs';
import { BasicInfo } from 'src/app/models/basicInfo';
import { DOC_HINTS, DocKind, isValidDocNo } from 'src/app/models/document-patterns';
import { dobFutureError } from 'src/app/models/dob';
import { ApiService } from 'src/app/service/api.service';
import { ApplicantComponent } from './applicant/applicant.component';

@Component({
  selector: 'app-personal',
  templateUrl: './personal.component.html',
  styleUrls: ['./personal.component.css'],
})
export class PersonalComponent implements OnInit {
  @Input() basicInfo: BasicInfo = new BasicInfo();
  @Input() APPLICANT_ID!: number;
  // Account type of the proposal (from the deposit tab). 'C' = Current account
  @Input() AccountType: string = '';
  isMinor: boolean = false;

  @ViewChildren(ApplicantComponent) applicantComps!: QueryList<ApplicantComponent>;

  applicants: number[] = [];
  noApplicantSize: number = 6;
  isGuardian: boolean = false;

  constructor(
    private api: ApiService,
    private message: NzNotificationService
  ) { }

  ngOnInit(): void {
    if (this.APPLICANT_ID) {
      this.getBasicInfo();
      this.loadAccountType();
    } else {
      this.updateApplicants();
    }
  }

  // Existing proposal: read the account type saved on the deposit tab so the
  // "Is Constituent?" checkbox shows without opening the deposit tab first.
  loadAccountType() {
    this.api.getDeposite(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0 && res['data'][0].ACCOUNT_TYPE) {
          this.AccountType = res['data'][0].ACCOUNT_TYPE;
        }
      },
    });
  }

  updateApplicants() {
    this.applicants = Array.from(
      { length: this.basicInfo.NO_OF_APPLICANT },
      (_, i) => i + 1
    );
  }

  addApplicant() {
    if (this.isGuardian && this.applicants.length >= 2) {
      this.message.error('Cannot add more than one guardian.', '');
      return;
    }
    this.basicInfo.NO_OF_APPLICANT++;
    this.updateApplicants();
  }

  addGuardian() {
    this.isGuardian = true;
    if (this.applicants.length < 2) {
      this.basicInfo.NO_OF_APPLICANT++;
      this.updateApplicants();
    }
  }

  removeGuardian() {
    this.isGuardian = false;
    if (this.basicInfo.NO_OF_APPLICANT === 2 && !this.basicInfo.IS_JOINT) {
      const hasApplicant2Data = this.basicInfo['CUSTOMER_ID_2'] || this.basicInfo['APPLICANT2_FIRST_NAME'] || this.basicInfo['AADHAAR_NO_2'] || this.basicInfo['PAN_NUMBER2'];
      if (!hasApplicant2Data) {
        this.removeApplicant(2);
      }
    }
  }

  handleIsMinor(isMinor: boolean) {
    this.isMinor = isMinor;
    if (this.basicInfo) {
      this.basicInfo.IS_MINOR = isMinor;
    }
    if (isMinor) {
      this.addGuardian();
    } else {
      this.removeGuardian();
    }
  }

  handleGuardianCustomerId(guardianId: string) {
    const cleanId = (guardianId || '').toString().trim();
    if (!cleanId) return;

    this.isMinor = true;
    if (this.basicInfo) {
      this.basicInfo.IS_MINOR = true;
      this.basicInfo['IS_OLD_CUSTOMER_2'] = true;
      this.basicInfo['CUSTOMER_ID_2'] = cleanId;
    }
    this.addGuardian();

    this.basicInfo['CBS_GUARDIAN_PROMISE'] = new Promise<void>((resolve) => {
      setTimeout(async () => {
        try {
          const guardianComp = this.applicantComps?.find((comp) => comp.applicantNo === 2);
          if (guardianComp) {
            guardianComp.onCustomerIdInput(cleanId);
            await guardianComp.searchCustomer();
          }
        } finally {
          if (this.basicInfo) {
            delete this.basicInfo['CBS_GUARDIAN_PROMISE'];
          }
          resolve();
        }
      });
    });
  }

  private readonly applicantSlotFields = [
    'CUSTOMER_ID', 'CKYC_NUMBER', 'VOTER_ID', 'LICENSE_NO', 'PASSPORT_NO',
    'AADHAAR_NO', 'DOB', 'GENDER', 'MOBILE', 'AGE', 'OTP_AUTH',
    'IS_OLD_CUSTOMER', 'CUSTOMER_TYPE', 'IS_CONSTITUENT',
    'DOCUMENTS_AUTHORITY', 'DOCUMENTS_ISSUE_PLACE',
    'CBS_APPLICANT_DATA', 'CBS_KYC_IMAGES', 'CBS_ANNUAL_INCOME',
    'CBS_ADDR_PROMISE', 'IS_FROZEN_CUSTOMER', 'FROZEN_CUST_ID', 'CBS_VERIFIED_CUST_ID'
  ];

  private clearApplicantSlot(slot: number) {
    if (!this.basicInfo || slot < 2) return;
    for (const key in this.basicInfo) {
      if (key.endsWith(`_${slot}`)) {
        delete this.basicInfo[key];
      }
    }
    delete this.basicInfo[`APPLICANT${slot}_FIRST_NAME`];
    delete this.basicInfo[`APPLICANT${slot}_MIDDLE_NAME`];
    delete this.basicInfo[`APPLICANT${slot}_LAST_NAME`];
    delete this.basicInfo[`PAN_NUMBER${slot}`];
    delete this.basicInfo[`AADHAAR_NUMBER${slot}`];
  }

  private moveApplicantSlot(fromSlot: number, toSlot: number) {
    if (!this.basicInfo || fromSlot === toSlot || fromSlot < 2 || toSlot < 2) return;
    this.clearApplicantSlot(toSlot);
    for (const prefix of this.applicantSlotFields) {
      const srcKey = `${prefix}_${fromSlot}`;
      if (Object.prototype.hasOwnProperty.call(this.basicInfo, srcKey)) {
        this.basicInfo[`${prefix}_${toSlot}`] = this.basicInfo[srcKey];
      }
    }
    for (const suffix of ['FIRST_NAME', 'MIDDLE_NAME', 'LAST_NAME']) {
      const srcKey = `APPLICANT${fromSlot}_${suffix}`;
      if (Object.prototype.hasOwnProperty.call(this.basicInfo, srcKey)) {
        this.basicInfo[`APPLICANT${toSlot}_${suffix}`] = this.basicInfo[srcKey];
      }
    }
    if (Object.prototype.hasOwnProperty.call(this.basicInfo, `PAN_NUMBER${fromSlot}`)) {
      this.basicInfo[`PAN_NUMBER${toSlot}`] = this.basicInfo[`PAN_NUMBER${fromSlot}`];
    }
    if (Object.prototype.hasOwnProperty.call(this.basicInfo, `AADHAAR_NUMBER${fromSlot}`)) {
      this.basicInfo[`AADHAAR_NUMBER${toSlot}`] = this.basicInfo[`AADHAAR_NUMBER${fromSlot}`];
    }
  }

  removeApplicant(applicantNo: number) {
    const idx = this.applicants.indexOf(applicantNo);
    if (idx === -1) return;

    if (this.isGuardian && applicantNo === 2) {
      this.isGuardian = false;
    }

    const prevCount = Math.max(Number(this.basicInfo.NO_OF_APPLICANT || this.applicants.length), this.applicants.length);
    for (let slot = applicantNo + 1; slot <= prevCount; slot++) {
      this.moveApplicantSlot(slot, slot - 1);
    }
    this.clearApplicantSlot(prevCount);

    this.basicInfo.NO_OF_APPLICANT = Math.max(1, prevCount - 1);
    if (this.basicInfo.NO_OF_APPLICANT <= 1) {
      this.basicInfo.IS_JOINT = false;
    }
    if (Array.isArray(this.basicInfo['applicants'])) {
      this.basicInfo['applicants'] = this.basicInfo['applicants'].slice(0, this.basicInfo.NO_OF_APPLICANT);
    }
    this.updateApplicants();
  }

  getBasicInfo() {
    this.api.getBasic(this.APPLICANT_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          const fresh = res['data'][0];
          if (this.basicInfo && typeof this.basicInfo === 'object') {
            for (const key of Object.keys(this.basicInfo)) {
              if (!(key in fresh)) {
                delete this.basicInfo[key];
              }
            }
            Object.assign(this.basicInfo, fresh);
          } else {
            this.basicInfo = fresh;
          }
          if (this.basicInfo['APPLICANTS_DATA']) {
            let applicants = this.basicInfo['APPLICANTS_DATA'];
            if (typeof applicants === 'string') {
              try {
                applicants = JSON.parse(applicants);
              } catch (e) {
                applicants = [];
              }
            }
            this.basicInfo['applicants'] = applicants;
            applicants.forEach((applicant: any, index: number) => {
              const i = index + 1;
              i == 1
                ? (this.basicInfo[`PRIMARY_APPLICANT_FIRST_NAME`] =
                  applicant.FIRST_NAME)
                : (this.basicInfo[`APPLICANT${i}_FIRST_NAME`] =
                  applicant.FIRST_NAME);
              i == 1
                ? (this.basicInfo[`PRIMARY_APPLICANT_MIDDLE_NAME`] =
                  applicant.MIDDLE_NAME)
                : (this.basicInfo[`APPLICANT${i}_MIDDLE_NAME`] =
                  applicant.MIDDLE_NAME);
              i == 1
                ? (this.basicInfo[`PRIMARY_APPLICANT_LAST_NAME`] =
                  applicant.LAST_NAME)
                : (this.basicInfo[`APPLICANT${i}_LAST_NAME`] =
                  applicant.LAST_NAME);
              this.basicInfo[`AADHAAR_NO_${i}`] = applicant.AADHAAR_NO;
              this.basicInfo[`PAN_NUMBER${i > 1 ? i : ''}`] =
                applicant.PAN_NUMBER;
              this.basicInfo[`CUSTOMER_ID_${i}`] = applicant.CUSTOMER_ID;
              this.basicInfo[`CKYC_NUMBER_${i}`] = applicant.CKYC_NUMBER;
              this.basicInfo[`VOTER_ID_${i}`] = applicant.VOTER_ID;
              this.basicInfo[`LICENSE_NO_${i}`] = applicant.LICENSE_NO;
              this.basicInfo[`DOB_${i}`] = applicant.DOB;
              this.basicInfo[`GENDER_${i}`] = applicant.GENDER;
              this.basicInfo[`MOBILE_${i}`] = applicant.MOBILE;
              this.basicInfo[`AGE_${i}`] = applicant.AGE;
              this.basicInfo[`OTP_AUTH_${i}`] = applicant.OTP_AUTH;
              this.basicInfo[`IS_OLD_CUSTOMER_${i}`] =
                applicant.IS_OLD_CUSTOMER;
              this.basicInfo[`CUSTOMER_TYPE_${i}`] = applicant.CUSTOMER_TYPE;
              this.basicInfo[`PASSPORT_NO_${i}`] = applicant.PASSPORT_NO;
              this.basicInfo[`IS_CONSTITUENT_${i}`] = !!applicant.IS_CONSTITUENT;
            });
          }
          this.basicInfo.IS_AADHAAR_DBT = this.basicInfo.IS_AADHAAR_DBT
            ? true
            : false;
          let age1 = Number(this.basicInfo['AGE_1']);
          if ((isNaN(age1) || age1 <= 0) && this.basicInfo['DOB_1']) {
            age1 = this.getAgeFromDob(this.basicInfo['DOB_1']);
          }
          const isMinor = (age1 > 0 && age1 < 18) || (age1 <= 0 && this.isMinorFlagTruthy(this.basicInfo.IS_MINOR));
          this.isMinor = isMinor;
          this.basicInfo.IS_MINOR = isMinor;
          this.isGuardian = isMinor;
          this.updateApplicants();
        }
      },
    });
  }

  private isMinorFlagTruthy(val: any): boolean {
    return val === true || val === 1 || val === '1' || val === 'true' || val === 'Y';
  }

  getAgeFromDob(dobVal: any): number {
    if (!dobVal || typeof dobVal !== 'string') return 0;
    const parts = dobVal.trim().split(' ')[0].split('T')[0].replace(/[-.]/g, '/').split('/').filter((p: any) => p.length > 0);
    if (parts.length === 3) {
      let day: number;
      let month: number;
      let year: number;
      if (parts[0].length === 4) {
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10);
        day = parseInt(parts[2], 10);
      } else {
        day = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10);
        year = parseInt(parts[2], 10);
      }
      if (year > 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        const today = new Date();
        let age = today.getFullYear() - year;
        const monthDiff = (today.getMonth() + 1) - month;
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
          age--;
        }
        return age >= 0 ? age : 0;
      }
    }
    return 0;
  }

  isApplicantMinor(applicantNo: number): boolean {
    let age = Number(this.basicInfo['AGE_' + applicantNo]);
    if ((isNaN(age) || age <= 0) && this.basicInfo['DOB_' + applicantNo]) {
      age = this.getAgeFromDob(this.basicInfo['DOB_' + applicantNo]);
    }
    if (age > 0) {
      return age < 18;
    }
    if (applicantNo === 1) {
      return this.isMinor || this.isMinorFlagTruthy(this.basicInfo.IS_MINOR);
    }
    return false;
  }

  hasFrozenCustomer(): boolean {
    if (!this.basicInfo) return false;
    const count = Math.max(Number(this.basicInfo.NO_OF_APPLICANT || 1), 1);
    for (let i = 1; i <= count; i++) {
      if (this.basicInfo['IS_FROZEN_CUSTOMER_' + i]) {
        return true;
      }
    }
    return false;
  }

  private isFrozenCustomerResponse(res: any): boolean {
    const data = res?.data;
    const orig = res?.original_data?.['Customer Details'];
    const flag = String(data?.FREEZCUST ?? orig?.FREEZCUST ?? '').trim().toUpperCase();
    return flag === 'Y' || data?.IS_FROZEN === true;
  }

  // Returns an error message for the first document number that has a wrong format, or null.
  documentFormatError(i: number, label: string): string | null {
    const checks: Array<{ key: string; kind: DocKind; name: string }> = [
      { key: 'AADHAAR_NO_' + i, kind: 'AADHAAR', name: 'Aadhaar Number' },
      { key: 'VOTER_ID_' + i, kind: 'VOTER_ID', name: 'Voter ID' },
      { key: 'LICENSE_NO_' + i, kind: 'DRIVING_LICENSE', name: 'Driving License Number' },
      { key: 'PASSPORT_NO_' + i, kind: 'PASSPORT', name: 'Passport Number' },
    ];
    for (const c of checks) {
      const raw = this.basicInfo[c.key];
      if (raw === undefined || raw === null || String(raw).trim() === '') continue;
      if (!isValidDocNo(c.kind, raw)) {
        return `${label} ${c.name} format is invalid. ${DOC_HINTS[c.kind]}`;
      }
    }
    return null;
  }

  save(skipValidation: boolean = false) {
    let personal: Subject<any> = new Subject();
    let isOk = true;

    // 1. Sync PAN Number from child components to basicInfo
    if (this.applicantComps) {
      for (let i = 1; i <= this.basicInfo.NO_OF_APPLICANT; i++) {
        const comp = this.applicantComps.find(c => c.applicantNo === i);
        if (comp && comp.aadhaarVerify?.pan_history?.PAN_NUMBER) {
          this.basicInfo['PAN_NUMBER' + (i > 1 ? i : '')] = comp.aadhaarVerify.pan_history.PAN_NUMBER.trim().toUpperCase();
        }
      }
    }

    // 2. Perform validations and duplicate checks asynchronously
    (async () => {
      try {
        const pendingGuardian = this.basicInfo?.['CBS_GUARDIAN_PROMISE'];
        if (pendingGuardian && typeof pendingGuardian.then === 'function') {
          await pendingGuardian;
        }
        if (!skipValidation && this.hasFrozenCustomer()) {
          this.message.error('No, this customer is frozen. Account cannot be opened.', '');
          personal.next({ code: 300 });
          personal.complete();
          return;
        }
        if (!skipValidation) {
          // Check guardian requirement and age
          const isMinor = this.isApplicantMinor(1);
          this.basicInfo.IS_MINOR = isMinor;
          this.isMinor = isMinor;
          if (!isMinor) {
            this.isGuardian = false;
          }
          const isGuardianRequired = this.isGuardian || isMinor;
          if (isGuardianRequired) {
            if (this.basicInfo.NO_OF_APPLICANT < 2) {
              this.message.error("Guardian is required for minor applicant.", "");
              isOk = false;
              personal.next({ code: 300 });
              personal.complete();
              return;
            } else {
              let guardianAge = Number(this.basicInfo['AGE_2']);
              if ((isNaN(guardianAge) || !guardianAge) && this.basicInfo['DOB_2']) {
                guardianAge = this.getAgeFromDob(this.basicInfo['DOB_2']);
              }
              if (guardianAge !== undefined && guardianAge !== null && guardianAge < 18) {
                this.message.error("Guardian cannot be a minor. Guardian must be 18 years or older.", "");
                isOk = false;
                personal.next({ code: 300 });
                personal.complete();
                return;
              }
            }
          }

          // Validate fields for each applicant (both new and existing customers)
          for (let i = 1; i <= this.basicInfo.NO_OF_APPLICANT; i++) {
            const isOld = this.basicInfo['IS_OLD_CUSTOMER_' + i];
            const title = this.basicInfo['CUSTOMER_TYPE_' + i];
            const firstName = this.basicInfo[i == 1 ? 'PRIMARY_APPLICANT_FIRST_NAME' : `APPLICANT${i}_FIRST_NAME`];
            const middleName = this.basicInfo[i == 1 ? 'PRIMARY_APPLICANT_MIDDLE_NAME' : `APPLICANT${i}_MIDDLE_NAME`];
            const lastName = this.basicInfo[i == 1 ? 'PRIMARY_APPLICANT_LAST_NAME' : `APPLICANT${i}_LAST_NAME`];
            const mobile = this.basicInfo['MOBILE_' + i];
            const dob = this.basicInfo['DOB_' + i];
            const docAuthority = this.basicInfo[i == 1 ? 'DOCUMENTS_AUTHORITY' : `DOCUMENTS_AUTHORITY_${i}`];
            const docIssuePlace = this.basicInfo[i == 1 ? 'DOCUMENTS_ISSUE_PLACE' : `DOCUMENTS_ISSUE_PLACE_${i}`];
            const panNumber = this.basicInfo['PAN_NUMBER' + (i > 1 ? i : '')];

            const isCurrentGuardian = this.isApplicantMinor(1) && i === 2;
            const label = i === 1 ? 'Primary Applicant' : (isCurrentGuardian ? 'Guardian' : `Applicant ${i}`);

            if (isOld) {
              const custId = this.basicInfo['CUSTOMER_ID_' + i];
              if (!custId || !String(custId).trim()) {
                this.message.error(`${label} Customer ID is mandatory for existing customer.`, '');
                isOk = false;
                break;
              }
            }

            if (!title || !String(title).trim()) {
              this.message.error(`${label} Title is mandatory.`, '');
              isOk = false;
              break;
            }
            if (!firstName || !String(firstName).trim()) {
              this.message.error(`${label} First Name is mandatory.`, '');
              isOk = false;
              break;
            }
            if (i === 1) {
              if (!middleName || !String(middleName).trim()) {
                this.message.error(`${label} Middle Name is mandatory.`, '');
                isOk = false;
                break;
              }
              if (!lastName || !String(lastName).trim()) {
                this.message.error(`${label} Last Name is mandatory.`, '');
                isOk = false;
                break;
              }
            }
            if (!dob || !String(dob).trim()) {
              this.message.error(`${label} Date of Birth is mandatory.`, '');
              isOk = false;
              break;
            }
            const dobError = dobFutureError(dob);
            if (dobError) {
              this.message.error(`${label} ${dobError}`, '');
              isOk = false;
              break;
            }
            if (!mobile || !String(mobile).trim()) {
              this.message.error(`${label} Mobile Number is mandatory.`, '');
              isOk = false;
              break;
            }
            const cleanMobile = String(mobile).trim();
            if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
              this.message.error(`${label} Mobile Number is invalid. It must be a 10-digit number starting with 6, 7, 8 or 9.`, '');
              isOk = false;
              break;
            }
            if (!docAuthority || !String(docAuthority).trim()) {
              this.message.error(`${label} Issued Document Authority is mandatory.`, '');
              isOk = false;
              break;
            }
            if (!docIssuePlace || !String(docIssuePlace).trim()) {
              this.message.error(`${label} Place of issue is mandatory.`, '');
              isOk = false;
              break;
            }
            const isMinor = this.isApplicantMinor(i);
            if (!isMinor) {
              if (!panNumber || !String(panNumber).trim()) {
                this.message.error(`${label} PAN Number is mandatory.`, '');
                isOk = false;
                break;
              }
            }
            if (panNumber && String(panNumber).trim()) {
              const formattedPan = String(panNumber).trim().toUpperCase();
              if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formattedPan)) {
                this.message.error(`${label} PAN Number format is invalid. It must be 10 characters (e.g., ABCDE1234F).`, '');
                isOk = false;
                break;
              }
              this.basicInfo['PAN_NUMBER' + (i > 1 ? i : '')] = formattedPan;
            } else {
              this.basicInfo['PAN_NUMBER' + (i > 1 ? i : '')] = '';
            }

            // Format checks for Aadhaar, voter ID, driving licence and passport (only when entered)
            const docError = this.documentFormatError(i, label);
            if (docError) {
              this.message.error(docError, '');
              isOk = false;
              break;
            }
          }

          // Verify Customer IDs and PANs against CBS (frozen / duplicate check for new account creation)
          if (isOk) {
            for (let i = 1; i <= this.basicInfo.NO_OF_APPLICANT; i++) {
              const isOld = this.basicInfo['IS_OLD_CUSTOMER_' + i];
              if (isOld) {
                const custId = String(this.basicInfo['CUSTOMER_ID_' + i] || '').trim();
                const verifiedId = String(this.basicInfo['CBS_VERIFIED_CUST_ID_' + i] || '').trim();
                if (custId && custId !== verifiedId) {
                  try {
                    const res: any = await lastValueFrom(this.api.searchCustomer(custId));
                    if (this.isFrozenCustomerResponse(res)) {
                      this.basicInfo['IS_FROZEN_CUSTOMER_' + i] = true;
                      this.basicInfo['FROZEN_CUST_ID_' + i] = custId;
                      this.message.error('No, this customer is frozen. Account cannot be opened.', '');
                      isOk = false;
                      break;
                    }
                    if (res?.code === 200 && res?.data && typeof res.data === 'object') {
                      this.basicInfo['CBS_VERIFIED_CUST_ID_' + i] = custId;
                    }
                  } catch (e: any) {
                    console.error("Customer ID freeze check error:", e);
                  }
                }
              } else if (!this.basicInfo.ID) {
                const panNumber = this.basicInfo['PAN_NUMBER' + (i > 1 ? i : '')];
                if (panNumber) {
                  try {
                    const res: any = await lastValueFrom(this.api.searchCustomer('', '', panNumber, 'PAN'));
                    if (this.isFrozenCustomerResponse(res)) {
                      this.basicInfo['IS_FROZEN_CUSTOMER_' + i] = true;
                      this.message.error('No, this customer is frozen. Account cannot be opened.', '');
                      isOk = false;
                      break;
                    }
                    const data = res?.data;
                    const isNotFound = !data || (typeof data === 'string' && (data.toLowerCase().includes('not found') || data.toLowerCase().includes('not existing')));
                    if (res?.code === 200 && data && typeof data === 'object' && (data.CUSTOMERID || data.CUSTOMER_ID) && data.ALREADY_EXIST === 'Y' && !isNotFound) {
                      const isCurrentGuardian = this.isApplicantMinor(1) && i === 2;
                      const label = i === 1 ? 'Primary Applicant' : (isCurrentGuardian ? 'Guardian' : `Applicant ${i}`);
                      this.message.error(`${label}'s PAN Number ${panNumber} already exists in CBS!`, '');
                      isOk = false;
                      break;
                    }
                  } catch (e: any) {
                    console.error("PAN search in CBS check error:", e);
                  }
                }
              }
            }
          }

          if (!isOk) {
            if (this.applicantComps) {
              this.applicantComps.forEach(comp => comp.markAllAsTouched());
            }
            personal.next({ code: 300 });
            personal.complete();
            return;
          }
        }

        // Wait for any pending frontend CBS address master resolution before building save payload
        for (let i = 1; i <= this.basicInfo.NO_OF_APPLICANT; i++) {
          const pendingAddr = this.basicInfo[`CBS_ADDR_PROMISE_${i}`];
          if (pendingAddr && typeof pendingAddr.then === 'function') {
            await pendingAddr;
          }
        }

        // If validations pass, construct the final applicants array and call API
        const applicantsData = [];
        const kycImages: Record<number, any> = {};
        const cbsApplicantMap: Record<number, any> = {};
        const cbsIncomeMap: Record<number, string> = {};
        for (let i = 1; i <= this.basicInfo.NO_OF_APPLICANT; i++) {
          const cbsExtra = this.basicInfo[`CBS_APPLICANT_DATA_${i}`];
          if (cbsExtra && typeof cbsExtra === 'object' && Object.keys(cbsExtra).length > 0) {
            cbsApplicantMap[i] = cbsExtra;
          }
          const cbsIncome = this.basicInfo[`CBS_ANNUAL_INCOME_${i}`];
          if (cbsIncome) {
            cbsIncomeMap[i] = String(cbsIncome);
          }
          const cbsKycImgs = this.basicInfo[`CBS_KYC_IMAGES_${i}`];
          if (cbsKycImgs && typeof cbsKycImgs === 'object' && Object.keys(cbsKycImgs).length > 0) {
            kycImages[i] = cbsKycImgs;
          }
          const applicant = {
            ...(cbsExtra && typeof cbsExtra === 'object' ? cbsExtra : {}),
            APPLICANT_NO: i,
            FIRST_NAME:
              this.basicInfo[
              i == 1 ? 'PRIMARY_APPLICANT_FIRST_NAME' : `APPLICANT${i}_FIRST_NAME`
              ],
            MIDDLE_NAME:
              this.basicInfo[
              i == 1
                ? 'PRIMARY_APPLICANT_MIDDLE_NAME'
                : `APPLICANT${i}_MIDDLE_NAME`
              ],
            LAST_NAME:
              this.basicInfo[
              i == 1 ? 'PRIMARY_APPLICANT_LAST_NAME' : `APPLICANT${i}_LAST_NAME`
              ],
            // Digits only (the input may show spaces); keep undefined when nothing was entered
            AADHAAR_NO: this.basicInfo[`AADHAAR_NO_${i}`] ? String(this.basicInfo[`AADHAAR_NO_${i}`]).replace(/\D/g, '') : this.basicInfo[`AADHAAR_NO_${i}`],
            PAN_NUMBER: this.basicInfo[`PAN_NUMBER${i > 1 ? i : ''}`],
            CUSTOMER_ID: this.basicInfo[`CUSTOMER_ID_${i}`],
            CKYC_NUMBER: this.basicInfo[`CKYC_NUMBER_${i}`],
            VOTER_ID: this.basicInfo[`VOTER_ID_${i}`],
            LICENSE_NO: this.basicInfo[`LICENSE_NO_${i}`],
            PASSPORT_NO: this.basicInfo[`PASSPORT_NO_${i}`],
            DOB: this.basicInfo[`DOB_${i}`],
            GENDER: this.basicInfo[`GENDER_${i}`],
            MOBILE: this.basicInfo[`MOBILE_${i}`],
            AGE: this.basicInfo[`AGE_${i}`],
            OTP_AUTH: this.basicInfo[`OTP_AUTH_${i}`],
            IS_OLD_CUSTOMER: this.basicInfo[`IS_OLD_CUSTOMER_${i}`],
            CUSTOMER_TYPE: this.basicInfo[`CUSTOMER_TYPE_${i}`],
            IS_MINOR: (i == 1) ? this.basicInfo['IS_MINOR'] : false,
            // Constituent flag is kept for applicants 2+ (never the guardian). Backend routes it on account type.
            IS_CONSTITUENT: i > 1 && !(this.isGuardian && i === 2) && !!this.basicInfo[`IS_CONSTITUENT_${i}`]
          };
          applicantsData.push(applicant);
        }

        const dataToSend: any = { ...this.basicInfo, applicants: applicantsData };
        for (let i = this.basicInfo.NO_OF_APPLICANT + 1; i <= 4; i++) {
          for (const prefix of this.applicantSlotFields) {
            dataToSend[`${prefix}_${i}`] = null;
          }
          dataToSend[`APPLICANT${i}_FIRST_NAME`] = null;
          dataToSend[`APPLICANT${i}_MIDDLE_NAME`] = null;
          dataToSend[`APPLICANT${i}_LAST_NAME`] = null;
          dataToSend[`PAN_NUMBER${i}`] = null;
          dataToSend[`AADHAAR_NUMBER${i}`] = null;
        }
        if (!this.basicInfo.IS_MINOR) {
          dataToSend['MINOR_DOB'] = null;
          dataToSend['GUARDIAN_NAME'] = null;
          dataToSend['RELATION_WITH_MINOR'] = null;
          dataToSend['GUARDIAN_DOB'] = null;
        }
        for (let i = 1; i <= 4; i++) {
          delete dataToSend[`CBS_KYC_IMAGES_${i}`];
          delete dataToSend[`CBS_ANNUAL_INCOME_${i}`];
          delete dataToSend[`CBS_ADDR_PROMISE_${i}`];
          delete dataToSend[`IS_FROZEN_CUSTOMER_${i}`];
          delete dataToSend[`FROZEN_CUST_ID_${i}`];
          delete dataToSend[`CBS_VERIFIED_CUST_ID_${i}`];
        }
        delete dataToSend['CBS_GUARDIAN_PROMISE'];

        if (!skipValidation && dataToSend.IS_OLD_CUSTOMER_1 && !dataToSend.CUSTOMER_ID_1) {
          this.message.error('Applicant 1 Customer ID is Mandatory', '');
          personal.next({ code: 300 });
          personal.complete();
          return;
        }

        if (!dataToSend.ID) {
          dataToSend.MAKER_USER_ID = Number(sessionStorage.getItem('USER_ID'));
          dataToSend.CREATED_BRANCH_ID = Number(
            sessionStorage.getItem('BRANCH_ID')
          );
          dataToSend.TRACK_ID = 1;
        }

        const apiCall = dataToSend.ID
          ? this.api.updateBasic(dataToSend)
          : this.api.addBasic(dataToSend);

        apiCall.subscribe({
          next: async (res) => {
            if (res.code == 200) {
              const savedApplicantId = Number(res['APPLICANT_ID'] || dataToSend.ID || this.APPLICANT_ID || 0);
              if (!dataToSend.ID && res['APPLICANT_ID']) {
                this.APPLICANT_ID = res['APPLICANT_ID'];
              }
              if (savedApplicantId > 0) {
                const syncTasks: Promise<void>[] = [];
                for (let i = 1; i <= this.basicInfo.NO_OF_APPLICANT; i++) {
                  if (cbsApplicantMap[i] || cbsIncomeMap[i]) {
                    syncTasks.push(
                      this.api.syncCbsApplicantDetails(savedApplicantId, i, cbsApplicantMap[i], cbsIncomeMap[i])
                    );
                  }
                  if (kycImages[i]) {
                    syncTasks.push(
                      this.api.syncCbsKycDocuments(savedApplicantId, i, kycImages[i])
                    );
                  }
                }
                if (syncTasks.length > 0) {
                  await Promise.all(syncTasks);
                }
              }
              for (let i = 1; i <= 4; i++) {
                delete this.basicInfo[`CBS_KYC_IMAGES_${i}`];
                delete this.basicInfo[`CBS_ANNUAL_INCOME_${i}`];
              }
              this.message.success(
                `Personal Information ${dataToSend.ID ? 'updated' : 'added'
                } successfully!`,
                ''
              );
              this.getBasicInfo();
              personal.next(res);
              personal.complete();
            } else {
              this.message.error(
                `Failed to ${dataToSend.ID ? 'update' : 'add'} personal info`,
                ''
              );
              personal.next(res);
              personal.complete();
            }
          },
          error: (err) => {
            this.message.error('Internal Server Error!', err);
            personal.error('err');
          },
        });
      } catch (err) {
        console.error("Error in personalComp save:", err);
        personal.next({ code: 300 });
        personal.complete();
      }
    })();

    return personal;
  }
}
