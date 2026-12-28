import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, lastValueFrom } from 'rxjs';
import {
  Aadhaar,
  Aadhaar_History,
  License_History,
  Pan_History,
  Voter_History,
} from 'src/app/models/aadhaar';
import { BasicInfo } from 'src/app/models/basicInfo';
import { DOC_HINTS, DocKind, isValidDocNo } from 'src/app/models/document-patterns';
import { dobFutureError } from 'src/app/models/dob';
import { ApiService } from 'src/app/service/api.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-applicant',
  templateUrl: './applicant.component.html',
  styleUrls: ['./applicant.component.css'],
})
export class ApplicantComponent implements OnInit, OnDestroy {
  @Input() applicantNo!: number;
  @Input() basicInfo: BasicInfo = new BasicInfo();
  @Input() APPLICANT_ID!: number;
  @Input() isGuardian: boolean = false;
  // Account type of the proposal ('C' = Current). Set by the parent from the deposit tab.
  @Input() AccountType: string = '';
  @Output() isMinor = new EventEmitter<boolean>();

  // "Is Constituent?" is asked only for applicants 2+ (not the guardian) on a current account
  get showConstituentCheckbox(): boolean {
    return this.AccountType === 'C' && this.applicantNo > 1 && !this.isGuardian;
  }
  @Output() guardianCustomerId = new EventEmitter<string>();

  aadhaarVerify: Aadhaar = new Aadhaar(this.api, this.message);
  enableDigiLocker = environment.enableDigiLocker;
  loadAadhaarButton = false;
  loadOtpButton = false;
  loadDigiLockerButton = false;
  loadPanButton = false;
  loadVoterButton: boolean = false;
  loadLicenseButton: boolean = false;

  private digilockerPollTimer: any = null;
  private activeDigiLockerWindow: Window | null = null;

  isCustomerIdGivenByUser: boolean = false;
  userProvidedCustomerId: string = '';

  constructor(
    private api: ApiService,
    private message: NzNotificationService
  ) { }

  ngOnInit(): void {
    this.getMasters();
    if (this.APPLICANT_ID) {
      this.getHistories();
    }
    const existingCustId = this.basicInfo['CUSTOMER_ID_' + this.applicantNo];
    if (this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] && existingCustId) {
      this.isCustomerIdGivenByUser = true;
      this.userProvidedCustomerId = String(existingCustId).trim();
    }
  }

  hasUserGivenCustomerId(): boolean {
    const isOld = !!this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo];
    const currentId = this.basicInfo['CUSTOMER_ID_' + this.applicantNo];
    return (
      this.isCustomerIdGivenByUser &&
      isOld &&
      !!(currentId && String(currentId).trim().length > 0)
    );
  }

  onCustomerIdInput(value: any) {
    const trimmed = value ? String(value).trim() : '';
    const frozenId = String(this.basicInfo['FROZEN_CUST_ID_' + this.applicantNo] || '').trim();
    if (!trimmed || trimmed !== frozenId) {
      this.basicInfo['IS_FROZEN_CUSTOMER_' + this.applicantNo] = false;
    }
    if (trimmed.length > 0) {
      this.isCustomerIdGivenByUser = true;
      this.userProvidedCustomerId = trimmed;
    } else {
      this.isCustomerIdGivenByUser = false;
      this.userProvidedCustomerId = '';
    }
  }

  onOldCustomerToggle(value: boolean) {
    if (!value) {
      this.isCustomerIdGivenByUser = false;
      this.userProvidedCustomerId = '';
      this.basicInfo['CUSTOMER_ID_' + this.applicantNo] = '';
      this.basicInfo['IS_FROZEN_CUSTOMER_' + this.applicantNo] = false;
      this.basicInfo['FROZEN_CUST_ID_' + this.applicantNo] = '';
      this.basicInfo['CBS_VERIFIED_CUST_ID_' + this.applicantNo] = '';
    } else {
      const currentId = this.basicInfo['CUSTOMER_ID_' + this.applicantNo];
      if (currentId && String(currentId).trim().length > 0) {
        this.isCustomerIdGivenByUser = true;
        this.userProvidedCustomerId = String(currentId).trim();
      }
    }
  }

  getHistories() {
    this.getAdhaarHistory();
    this.getPanHistory();
    this.getVoterData();
    this.getLicenseData();
  }

  MASTERS = [{ id: 2, data: <any>[], name: 'title' }];

  async getMasters() {
    for (let i = 0; i < this.MASTERS.length; i++) {
      let result = await lastValueFrom(this.api.getMasters(this.MASTERS[i].id));

      if (result['code'] == 200 && result['data'].length > 0) {
        this.MASTERS[i].data = result['data'];
      }
    }
  }

  // The typed number lives in basicInfo (it is what gets saved), so validate that
  isAadhaarValid(): boolean {
    return isValidDocNo('AADHAAR', this.basicInfo?.['AADHAAR_NO_' + this.applicantNo]);
  }

  // ngx-mask replaces its whole pattern list when this is passed, so it only lists the keys PAN uses:
  // K = letter, N = digit. Both are shown as * while hiddenInput is on, so the PAN is hidden like Aadhaar.
  panMaskPatterns = {
    K: { pattern: new RegExp('[A-Za-z]'), symbol: '*' },
    N: { pattern: new RegExp('[0-9]'), symbol: '*' },
  };

  // Message shown under a document field while its value is non-empty and not in the right format; null otherwise.
  docFormatHint(kind: DocKind, value: unknown): string | null {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (!text) return null;
    return isValidDocNo(kind, text) ? null : DOC_HINTS[kind];
  }

  async getOtp() {
    if (!this.isAadhaarValid()) {
      this.message.error('Please enter valid 12-digit Aadhaar number.', '');
      return;
    }
    this.loadOtpButton = true;
    // OTP and CBS search read the Aadhaar number from aadhar_history, so copy the typed digits there
    this.aadhaarVerify.aadhar_history.AADHAAR_NUMBER = String(this.basicInfo['AADHAAR_NO_' + this.applicantNo]).replace(/\D/g, '');

    try {
      const canProceed = await this.searchAadhaar();
      if (!canProceed) {
        this.loadOtpButton = false;
        return;
      }
    } catch (e) {
      console.error('CBS search by Aadhaar error:', e);
    }

    if ((await this.checkBalance(1)) == 0) {
      this.loadOtpButton = false;
      return;
    }

    let otpData = this.aadhaarVerify.getOTP();
    otpData.subscribe({
      next: (res) => {
        this.loadOtpButton = false;
      },
      error: () => {
        this.loadOtpButton = false;
      },
    });
  }

  ngOnDestroy(): void {
    this.clearDigiLockerPolling();
    this.closeDigiLockerWindow();
  }

  private clearDigiLockerPolling() {
    if (this.digilockerPollTimer) {
      clearInterval(this.digilockerPollTimer);
      this.digilockerPollTimer = null;
    }
  }

  private closeDigiLockerWindow() {
    try {
      if (this.activeDigiLockerWindow && !this.activeDigiLockerWindow.closed) {
        this.activeDigiLockerWindow.close();
      }
    } catch {
      // Ignore if browser blocks window close
    }
    this.activeDigiLockerWindow = null;
  }

  async initializeDigiLockerVerification() {
    if (!this.isAadhaarValid()) {
      this.message.error('Please enter valid 12-digit Aadhaar number.', '');
      return;
    }

    this.aadhaarVerify.aadhar_history.AADHAAR_NUMBER = String(this.basicInfo['AADHAAR_NO_' + this.applicantNo]).replace(/\D/g, '');

    if ((await this.checkBalance(1)) == 0) {
      return;
    }

    this.clearDigiLockerPolling();
    this.closeDigiLockerWindow();

    // Open a centered popup synchronously on user click so popup blockers allow it
    const width = 560;
    const height = 720;
    const left = Math.max(0, Math.round((window.screen.width - width) / 2));
    const top = Math.max(0, Math.round((window.screen.height - height) / 2));
    const childWindow = window.open(
      '',
      'digilocker_verification',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    this.loadDigiLockerButton = true;
    this.aadhaarVerify.initializeAadhaarVerification().subscribe({
      next: (res) => {
        this.loadDigiLockerButton = false;
        if (res !== true || !this.aadhaarVerify.meta.url) {
          if (childWindow && !childWindow.closed) childWindow.close();
          return;
        }
        if (childWindow) {
          childWindow.location.href = this.aadhaarVerify.meta.url;
          this.activeDigiLockerWindow = childWindow;
          this.aadhaarVerify.verfication_window_open = true;

          let statusRequestInFlight = false;
          const startedAt = Date.now();
          const maxWaitMs = 10 * 60 * 1000;

          this.digilockerPollTimer = setInterval(() => {
            if (Date.now() - startedAt > maxWaitMs) {
              this.clearDigiLockerPolling();
              this.closeDigiLockerWindow();
              this.aadhaarVerify.verfication_window_open = false;
              this.message.error('Verification Expired', 'DigiLocker session expired. Please try again.');
              return;
            }

            if (childWindow.closed) {
              this.clearDigiLockerPolling();
              this.activeDigiLockerWindow = null;
              this.aadhaarVerify.verfication_window_open = false;
              const clientId = this.aadhaarVerify.meta.client_id;
              if (clientId) {
                this.loadDigiLockerButton = true;
                this.api.Aadhaar_GetStatus(clientId).subscribe({
                  next: (statusRes: any) => {
                    const s = statusRes?.data || {};
                    if (s.completed) {
                      this.getDigiLockerData(true);
                    } else {
                      this.loadDigiLockerButton = false;
                    }
                  },
                  error: () => {
                    this.loadDigiLockerButton = false;
                  },
                });
              }
              return;
            }

            if (statusRequestInFlight || !this.aadhaarVerify.meta.client_id) return;
            statusRequestInFlight = true;

            this.api.Aadhaar_GetStatus(this.aadhaarVerify.meta.client_id).subscribe({
              next: (statusRes: any) => {
                statusRequestInFlight = false;
                const s = statusRes?.data || {};
                if (s.failed) {
                  this.clearDigiLockerPolling();
                  this.closeDigiLockerWindow();
                  this.aadhaarVerify.verfication_window_open = false;
                  this.message.error('Verification Failed', s.error_description || 'DigiLocker verification failed.');
                  return;
                }
                if (s.completed) {
                  this.clearDigiLockerPolling();
                  this.closeDigiLockerWindow();
                  this.aadhaarVerify.verfication_window_open = false;
                  this.getDigiLockerData(true);
                }
              },
              error: () => {
                statusRequestInFlight = false;
              },
            });
          }, 1500);
        } else {
          alert('Please allow popups');
        }
      },
      error: () => {
        this.loadDigiLockerButton = false;
        if (childWindow && !childWindow.closed) childWindow.close();
      },
    });
  }

  getDigiLockerData(skipStatusPoll = false) {
    this.loadDigiLockerButton = true;
    this.aadhaarVerify.getDigiLockerData(skipStatusPoll).subscribe({
      next: (res: any) => {
        if (res == true) {
          this.saveAadhaarData();
          this.Hit(1);
        }

        if (this.aadhaarVerify.pan_history.IS_VERIFIED && this.aadhaarVerify.pan_history.PAN_NUMBER) {
          this.basicInfo['PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '')] =
            this.aadhaarVerify.pan_history.PAN_NUMBER;
          this.savePanData();
          this.Hit(2);
        }

        this.loadDigiLockerButton = false;
      },
      error: () => {
        this.loadDigiLockerButton = false;
      },
    });
  }

  getAadhaarData() {
    if (!this.aadhaarVerify.meta.otp) {
      this.message.error('Please enter OTP first', '');
      return;
    }
    this.loadAadhaarButton = true;
    let aadhar_data = this.aadhaarVerify.getData();
    aadhar_data.subscribe({
      next: (res) => {
        if (res == true) {
          this.saveAadhaarData();
          this.Hit(1);
        }
        this.loadAadhaarButton = false;
      },
      error: (err) => {
        this.loadAadhaarButton = false;
      },
    });
  }

  saveAadhaarData() {
    this.aadhaarVerify.aadhar_history.APPLICANT_ID = this.APPLICANT_ID;
    this.aadhaarVerify.aadhar_history.APPLICANT_NO = this.applicantNo;
    this.aadhaarVerify.aadhar_history.ADDRESS_ID = [
      this.aadhaarVerify.aadhar_address,
    ];
    this.basicInfo['AADHAAR_NO_' + this.applicantNo] =
      this.aadhaarVerify.aadhar_history.AADHAAR_NUMBER;
    this.saveAadhaar(this.aadhaarVerify.aadhar_history);
  }

  private saveAadhaar(data: Aadhaar_History) {
    const apiCall = data.ID
      ? this.api.updateAadhaarData(data)
      : this.api.createAadhaarData(data);
    apiCall.subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.getAdhaarHistory();
        }
      },
    });
  }

  getAdhaarHistory() {
    const rawAadhaar = this.basicInfo['AADHAAR_NO_' + this.applicantNo];
    const aadhaar_no = rawAadhaar !== undefined && rawAadhaar !== null ? String(rawAadhaar).replace(/\D/g, '') : '';
    if (!aadhaar_no || !/^\d{12}$/.test(aadhaar_no)) return;

    this.api.getAadhaarData(this.applicantNo, aadhaar_no).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.aadhaarVerify.aadhar_history = res['data'][0];
          if (this.aadhaarVerify.aadhar_history.ADDRESS_ID.length > 0) {
            this.aadhaarVerify.aadhar_address =
              this.aadhaarVerify.aadhar_history.ADDRESS_ID[0];
          }
          this.aadhaarVerify.MakeHistory();
        }
      },
    });
  }

  async verifyPan() {
    const rawPan = this.basicInfo[
      'PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '')
    ];
    if (!rawPan || !rawPan.trim()) {
      this.message.error('Please enter a PAN Number first.', '');
      return;
    }
    const formattedPan = rawPan.trim().toUpperCase();
    if (!isValidDocNo('PAN', formattedPan)) {
      this.message.error('PAN Number format is invalid. ' + DOC_HINTS.PAN, '');
      return;
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formattedPan)) {
      this.message.error('Invalid PAN Number format. Must be 10 characters (e.g., ABCDE1234F).', '');
      return;
    }
    this.basicInfo[
      'PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '')
    ] = formattedPan;
    this.aadhaarVerify.pan_history.PAN_NUMBER = formattedPan;

    if ((await this.checkBalance(2)) == 0) return;
    // if (!(await this.searchPAN())) return;

    this.loadPanButton = true;
    let panverify = this.aadhaarVerify.verifyPan();
    panverify.subscribe({
      next: (res) => {
        if (res == true) {
          this.basicInfo[
            'PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '')
          ] = this.aadhaarVerify.pan_history.PAN_NUMBER;
          this.savePanData();
          this.Hit(2);
        }
        this.loadPanButton = false;
      },
      error: () => {
        this.loadPanButton = false;
      },
    });
  }

  savePanData() {
    this.aadhaarVerify.pan_history.APPLICANT_NO = this.applicantNo;
    if (this.basicInfo?.ID) {
      this.aadhaarVerify.pan_history.APPLICANT_ID = this.basicInfo.ID;
    }
    this.savePAN(this.aadhaarVerify.pan_history);
  }

  savePAN(PAN: Pan_History) {
    const apiCall = PAN.ID
      ? this.api.updatePanData(PAN)
      : this.api.createPanData(PAN);
    apiCall.subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.getPanHistory();
        }
      },
    });
  }

  getPanHistory() {
    let pan_no =
      this.basicInfo[
      'PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '')
      ];
    if (!pan_no) return;

    this.api.getPanData(this.applicantNo, pan_no).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.aadhaarVerify.pan_history = res['data'][0];
        }
      },
    });
  }

  async verifyVoterID() {
    const voterNo = this.basicInfo['VOTER_ID_' + this.applicantNo];
    if (!isValidDocNo('VOTER_ID', voterNo)) {
      this.message.error('Voter ID format is invalid. ' + DOC_HINTS.VOTER_ID, '');
      return;
    }
    if ((await this.checkBalance(3)) == 0) return;

    this.loadVoterButton = true;
    // Verify the number currently typed on the form (the input is bound to basicInfo)
    this.aadhaarVerify.voter_history.EPIC_NO = String(this.basicInfo['VOTER_ID_' + this.applicantNo] || '').trim();
    let voterVerify = this.aadhaarVerify.verifyVoterID();
    voterVerify.subscribe({
      next: (res) => {
        if (res == true) {
          this.basicInfo['VOTER_ID_' + this.applicantNo] =
            this.aadhaarVerify.voter_history.EPIC_NO;
          this.saveVoterData();
          this.Hit(3);
        }
        this.loadVoterButton = false;
      },
      error: () => {
        this.loadVoterButton = false;
      },
    });
  }

  saveVoterData() {
    this.saveVoter(this.aadhaarVerify.voter_history);
  }

  saveVoter(Voter: Voter_History) {
    const apiCall = Voter.ID
      ? this.api.updateVoterHistory(Voter)
      : this.api.createVoterHistory(Voter);
    apiCall.subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.getVoterData();
        }
      },
    });
  }

  getVoterData() {
    let voter_id = this.basicInfo['VOTER_ID_' + this.applicantNo];
    if (!voter_id) return;

    this.api.getVoterHistory(voter_id).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.aadhaarVerify.voter_history = res['data'][0];
        }
      },
    });
  }

  async verifyLicense() {
    const licenseNo = this.basicInfo['LICENSE_NO_' + this.applicantNo];
    if (!isValidDocNo('DRIVING_LICENSE', licenseNo)) {
      this.message.error('Driving License format is invalid. ' + DOC_HINTS.DRIVING_LICENSE, '');
      return;
    }
    if ((await this.checkBalance(4)) == 0) return;

    this.loadLicenseButton = true;
    // Verify the number currently typed on the form (the input is bound to basicInfo)
    this.aadhaarVerify.license_history.LICENSE_NUMBER = String(this.basicInfo['LICENSE_NO_' + this.applicantNo] || '').trim();
    let licenseVerify = this.aadhaarVerify.getLicenseData();
    licenseVerify.subscribe({
      next: (res) => {
        if (res == true) {
          this.basicInfo['LICENSE_NO_' + this.applicantNo] =
            this.aadhaarVerify.license_history.LICENSE_NUMBER;
          this.saveLicenseData();
          this.Hit(4);
        }
        this.loadLicenseButton = false;
      },
      error: () => {
        this.loadLicenseButton = false;
      },
    });
  }

  saveLicenseData() {
    this.saveLicense(this.aadhaarVerify.license_history);
  }

  saveLicense(license: License_History) {
    const apiCall = license.ID
      ? this.api.updateLicenseHistory(license)
      : this.api.createLicenseHistory(license);
    apiCall.subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.getLicenseData();
        }
      },
    });
  }

  getLicenseData() {
    let license_no = this.basicInfo['LICENSE_NO_' + this.applicantNo];
    if (!license_no) return;

    this.api.getLicenseHistory(license_no).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.aadhaarVerify.license_history = res['data'][0];
        }
      },
    });
  }

  async checkBalance(doc_id: number) {
    let suffR = await lastValueFrom(this.api.checkSufBal(doc_id));
    if (suffR['code'] == 200) {
      if (!suffR['isSufficient']) {
        this.message.error('Insufficient Balance.', 'Please Recharge.');
        return 0;
      }
      return 1;
    } else {
      this.message.error('Something went wrong.', 'Failed to fetch balance.');
      return 0;
    }
  }

  Hit(doc_type: number) {
    let BRANCH_ID = Number(sessionStorage.getItem('BRANCH_ID'));
    let USER_ID = Number(sessionStorage.getItem('USER_ID'));
    lastValueFrom(this.api.docVerifyHit(BRANCH_ID, USER_ID, doc_type));
  }

  getAgeFromDob(dobVal: any): number {
    if (!dobVal || typeof dobVal !== 'string') return 0;
    const parts = dobVal.trim().split(' ')[0].split('T')[0].replace(/[-.]/g, '/').split('/').filter((p: any) => p.length > 0);
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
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

  isMinorApplicant(): boolean {
    let age = Number(this.basicInfo?.['AGE_' + this.applicantNo]);
    if ((isNaN(age) || age <= 0) && this.basicInfo?.['DOB_' + this.applicantNo]) {
      age = this.getAgeFromDob(this.basicInfo['DOB_' + this.applicantNo]);
    }
    if (age > 0) {
      return age < 18;
    }
    if (this.applicantNo === 1) {
      return Boolean(this.basicInfo?.IS_MINOR);
    }
    return false;
  }

  calculateAge() {
    let dob_key: any = 'DOB_' + this.applicantNo;
    let age_key: any = 'AGE_' + this.applicantNo;
    let dobVal = this.basicInfo[dob_key];

    if (dobVal && typeof dobVal === 'string') {
      const formattedDob = this.convertDate(dobVal);
      if (formattedDob !== dobVal && formattedDob.length === 10) {
        this.basicInfo[dob_key] = formattedDob;
      }

      const futureError = dobFutureError(formattedDob);
      if (futureError) {
        this.message.error(`Applicant ${this.applicantNo}: ${futureError}`, '');
        this.basicInfo[age_key] = 0;
        return;
      }

      const parts = formattedDob.split('/');
      if (parts.length === 3) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const year = parseInt(parts[2], 10);
        const currentYear = new Date().getFullYear();

        if (year > 1900 && year <= currentYear && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const today = new Date();
          let age = today.getFullYear() - year;
          const monthDiff = (today.getMonth() + 1) - month;

          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
            age--;
          }

          if (age >= 0 && age < 120) {
            this.basicInfo[age_key] = age;
            if (this.applicantNo === 1) {
              const isMinor = age < 18;
              this.basicInfo.IS_MINOR = isMinor;
              this.isMinor.emit(isMinor);
            } else if ((this.isGuardian || (this.applicantNo === 2 && Boolean(this.basicInfo.IS_MINOR))) && age < 18) {
              this.message.error("Guardian cannot be a minor. Guardian must be 18 years or older.", "");
            }
            return;
          }
        }
      }
    }

    this.basicInfo[age_key] = 0;
    if (this.applicantNo === 1 && !this.basicInfo['DOB_1']) {
      this.basicInfo.IS_MINOR = false;
      this.isMinor.emit(false);
    }
  }

  isSearchingCustomer: boolean = false;

  async searchCustomer() {
    const customerId = this.basicInfo['CUSTOMER_ID_' + this.applicantNo];
    if (customerId) {
      this.isCustomerIdGivenByUser = true;
      this.userProvidedCustomerId = String(customerId).trim();
      this.isSearchingCustomer = true;
      try {
        let res: any = await lastValueFrom(this.api.searchCustomer(String(customerId).trim()));
        this.handleSearchResponse(res, true);
      } catch (err: any) {
        this.handleSearchError(err, true);
      } finally {
        this.isSearchingCustomer = false;
      }
    } else {
      this.message.error('Please Enter Customer ID.', '');
    }
  }

  async searchAadhaar(): Promise<boolean> {
    const aadhaarNo = this.aadhaarVerify?.aadhar_history?.AADHAAR_NUMBER;
    if (aadhaarNo) {
      try {
        const cleanAadhaar = aadhaarNo.replace(/\D/g, '');
        const searchVal = cleanAadhaar.length === 12 ? cleanAadhaar : aadhaarNo;
        let res: any = await lastValueFrom(
          this.api.searchCustomer('', searchVal, '', 'AADHAAR_NO')
        );
        return this.handleSearchResponse(res, false);
      } catch (err: any) {
        return this.handleSearchError(err, false);
      }
    }
    return true;
  }

  async searchPAN() {
    const panNo = this.aadhaarVerify.pan_history.PAN_NUMBER;
    if (panNo) {
      try {
        let res: any = await lastValueFrom(
          this.api.searchCustomer('', '', panNo, 'PAN')
        );
        return this.handleSearchResponse(res, false);
      } catch (err: any) {
        return this.handleSearchError(err, false);
      }
    }
    return true;
  }

  private isNotFoundMessage(dataOrMsg: any): boolean {
    if (dataOrMsg === null || dataOrMsg === undefined) return false;
    if (typeof dataOrMsg === 'string') {
      const str = dataOrMsg.toLowerCase();
      return (
        str.includes('member details not found') ||
        str.includes('not found') ||
        str.includes('not existing') ||
        str.includes('no customer found') ||
        str.includes('record not found') ||
        str.includes('does not exist')
      );
    }
    if (typeof dataOrMsg === 'object') {
      if (Array.isArray(dataOrMsg) && dataOrMsg.length === 0) return true;
      const str = JSON.stringify(dataOrMsg).toLowerCase();
      return str.includes('member details not found') || str.includes('not found') || str.includes('record not found');
    }
    return false;
  }

  private handleSearchResponse(res: any, isExplicitSearch: boolean = false): boolean {
    if (res?.code === 200 || res?.status === 200 || res?.status === 'SUCCESS' || res?.data) {
      let searchData = res.data !== undefined ? res.data : res;

      if (typeof searchData === 'string') {
        try {
          searchData = JSON.parse(searchData);
        } catch (e) { }
      }

      if (Array.isArray(searchData)) {
        if (searchData.length > 0) {
          searchData = searchData[0];
        } else {
          searchData = null;
        }
      } else if (searchData && typeof searchData === 'object' && Array.isArray(searchData.data)) {
        if (searchData.data.length > 0) {
          searchData = searchData.data[0];
        }
      }

      if (this.isNotFoundMessage(searchData)) {
        this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] = false;
        if (isExplicitSearch) {
          this.message.warning('Customer details not found in CBS.', '');
          return false;
        }
        return true;
      }

      if (searchData && typeof searchData === 'object') {
        const originalCustomer = res?.original_data?.['Customer Details'] || {};
        const originalKyc = res?.original_data?.['KYC Details'] || {};
        const originalImpRaw = res?.original_data?.['Impairment Details'] || res?.original_data?.['Disability Details'] || {};
        const originalImp = Array.isArray(originalImpRaw) ? (originalImpRaw[0] || {}) : originalImpRaw;
        const mergedData = Object.assign({}, originalCustomer, originalKyc, originalImp, searchData);
        if (res?.original_data?.['Address Details']) {
          mergedData._RAW_ADDRESSES = res.original_data['Address Details'];
        }
        if (res?.original_data?.SIGN_IMAGE && !mergedData.SIGN_IMAGE) {
          mergedData.SIGN_IMAGE = res.original_data.SIGN_IMAGE;
        }
        if (res?.original_data?.PHOTO_IMAGE && !mergedData.PHOTO_IMAGE) {
          mergedData.PHOTO_IMAGE = res.original_data.PHOTO_IMAGE;
        }

        const custId = (
          mergedData.CUSTOMERID ||
          mergedData.CUSTOMER_ID ||
          mergedData.CUST_ID ||
          mergedData.customerId ||
          mergedData.CUSTID ||
          ''
        ).toString().trim();

        const freezeFlag = String(
          mergedData.FREEZCUST ?? originalCustomer.FREEZCUST ?? res?.data?.FREEZCUST ?? ''
        ).trim().toUpperCase();
        if (freezeFlag === 'Y' || mergedData.IS_FROZEN === true || res?.data?.IS_FROZEN === true) {
          this.markCustomerFrozen(custId);
          return false;
        }

        const firstName = mergedData.FIRST_NAME || mergedData.FIRSTNAME || mergedData.F_NAME || mergedData.FNAME || mergedData.FIRST_NAME_M || mergedData.CUST_FIRST_NAME;
        const pan = mergedData.PAN || mergedData.PAN_NO || mergedData.PAN_NUMBER;
        const aadhaar = mergedData.CUSTUIN || mergedData.AADHAAR_NO || mergedData.AADHAAR_NUMBER || mergedData.AADHAAR || mergedData.UID;
        const mobile = mergedData.MOBILE || mergedData.MOBILE_NO || mergedData.MOBILE_NUMBER || mergedData.MOBILENO;

        const isAlreadyExist =
          mergedData.ALREADY_EXIST === 'Y' ||
          mergedData.already_exist === 'Y' ||
          res?.original_data?.['Having individual account'] === 'Y' ||
          !!originalCustomer.CUSTOMERID;

        if (custId || firstName || pan || aadhaar || mobile) {
          this.basicInfo['IS_FROZEN_CUSTOMER_' + this.applicantNo] = false;
          this.basicInfo['FROZEN_CUST_ID_' + this.applicantNo] = '';
          if (custId) {
            this.basicInfo['CBS_VERIFIED_CUST_ID_' + this.applicantNo] = custId;
          }
          if (isExplicitSearch) {
            this.isCustomerIdGivenByUser = true;
            this.userProvidedCustomerId = custId;
            this.message.success('Customer details fetched and auto-filled successfully.', '');
            this.populateFieldsFromSearch(mergedData);
            return true;
          }

          if (isAlreadyExist) {
            if (this.hasUserGivenCustomerId()) {
              // Case 2: Customer ID was given by user -> DO NOT block OTP
              const userCustId = (this.userProvidedCustomerId || this.basicInfo['CUSTOMER_ID_' + this.applicantNo] || '').toString().trim();
              if (custId && userCustId && custId !== userCustId) {
                this.message.error(
                  `This Aadhaar number is already linked to another Customer ID (${custId}) in CBS.`,
                  ''
                );
                return false;
              }
              this.populateFieldsFromSearch(mergedData);
              return true;
            } else {
              // Case 1: Customer ID was NOT given by user -> show customer already present and BLOCK sending OTP
              const msg = custId
                ? `Customer already exists in CBS with Customer ID: ${custId}.`
                : 'Customer already exists in CBS.';
              this.message.error(
                msg,
                'OTP sending is blocked. Please provide Customer ID to proceed.'
              );
              this.populateFieldsFromSearch(mergedData);
              this.isCustomerIdGivenByUser = false;
              this.userProvidedCustomerId = '';
              return false; // BLOCK sending OTP
            }
          }

          this.populateFieldsFromSearch(mergedData);
          return true;
        }
      }

      this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] = false;
      if (isExplicitSearch) {
        this.message.warning('Customer details not found in CBS.', '');
        return false;
      }
      return true;
    }

    if (
      res?.code === 404 ||
      res?.code === 400 ||
      this.isNotFoundMessage(res?.data) ||
      this.isNotFoundMessage(res?.message)
    ) {
      this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] = false;
      if (isExplicitSearch) {
        this.message.warning('Customer details not found in CBS.', '');
        return false;
      }
      return true;
    }

    if (isExplicitSearch) {
      this.message.error('Something Went Wrong while searching customer.', '');
      return false;
    }
    return true;
  }

  private handleSearchError(err: any, isExplicitSearch: boolean = false): boolean {
    const errData =
      err?.error?.data || err?.error?.message || err?.error || err?.message || '';
    if (
      this.isNotFoundMessage(errData) ||
      err?.status === 404 ||
      err?.status === 400
    ) {
      this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] = false;
      if (isExplicitSearch) {
        this.message.warning('Customer details not found in CBS.', '');
        return false;
      }
      return true;
    }

    if (isExplicitSearch) {
      this.message.error('Something Went Wrong while searching customer.', '');
      return false;
    }
    return true;
  }

  private normalizeTitle(rawTitle: any): string {
    const clean = (rawTitle || '').toString().trim();
    if (!clean) return '';
    const titles = this.MASTERS?.[0]?.data;
    if (Array.isArray(titles) && titles.length > 0) {
      const cleanUpperNoDot = clean.replace(/\.+$/, '').toUpperCase();
      const match = titles.find((t: any) =>
        String(t.TITLEID || '').trim() === clean ||
        String(t.TITLEDESC || '').trim().toUpperCase() === clean.toUpperCase() ||
        String(t.TITLEDESC || '').replace(/\.+$/, '').trim().toUpperCase() === cleanUpperNoDot
      );
      if (match && match.TITLEDESC) {
        return match.TITLEDESC;
      }
    }
    const upperNoDot = clean.replace(/\.+$/, '').toUpperCase();
    if (upperNoDot === 'SHRIMTI' || upperNoDot === 'SHRIMATI') {
      const titlesList = Array.isArray(this.MASTERS?.[0]?.data) ? this.MASTERS[0].data : [];
      const smtMatch = titlesList.find((t: any) => ['SMT.', 'SMT', 'MRS.', 'MRS'].includes(String(t.TITLEDESC || '').trim().toUpperCase()));
      return smtMatch?.TITLEDESC || 'MRS.';
    }
    if (['MR', 'MRS', 'MS', 'SMT', 'SHRI', 'KUM', 'COL'].includes(upperNoDot)) {
      return `${upperNoDot}.`;
    }
    return clean;
  }

  private normalizeCbsImage(raw: any): string {
    const val = this.cleanSearchVal(raw);
    if (!val || val.length < 32) return '';
    if (/^data:image\/[a-zA-Z0-9+.-]+;base64,/i.test(val)) {
      return val;
    }
    const cleaned = val.replace(/\s+/g, '');
    const mime = cleaned.startsWith('iVBOR') ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${cleaned}`;
  }

  private markCustomerFrozen(custId: string = ''): void {
    const cleanId = (custId || this.basicInfo['CUSTOMER_ID_' + this.applicantNo] || '').toString().trim();
    this.basicInfo['IS_FROZEN_CUSTOMER_' + this.applicantNo] = true;
    this.basicInfo['FROZEN_CUST_ID_' + this.applicantNo] = cleanId;
    this.basicInfo['CBS_VERIFIED_CUST_ID_' + this.applicantNo] = '';
    delete this.basicInfo['CBS_APPLICANT_DATA_' + this.applicantNo];
    delete this.basicInfo['CBS_ANNUAL_INCOME_' + this.applicantNo];
    delete this.basicInfo['CBS_KYC_IMAGES_' + this.applicantNo];
    delete this.basicInfo['CBS_ADDR_PROMISE_' + this.applicantNo];
    const title = cleanId ? `Customer (${cleanId}) is frozen.` : 'This customer is frozen.';
    this.message.error(title, 'No, this customer is frozen. Account cannot be opened or submitted.');
  }

  private cleanSearchVal(val: any): string {
    if (val === undefined || val === null) return '';
    const s = String(val).trim();
    if (!s || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') return '';
    return s;
  }

  private populateFieldsFromSearch(data: any) {
    const custId = data.CUSTOMERID || data.CUSTOMER_ID || data.CUST_ID || data.customerId || data.CUSTID || this.basicInfo['CUSTOMER_ID_' + this.applicantNo];
    this.basicInfo['CUSTOMER_ID_' + this.applicantNo] = custId;
    this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] = true;

    // PAN Number
    const pan = (data.PAN || data.PAN_NO || data.PAN_NUMBER || data.pan_no || data.pan || '').toString().trim().toUpperCase();
    if (pan) {
      const panKey = 'PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '');
      this.basicInfo[panKey] = pan;
      this.aadhaarVerify.pan_history.PAN_NUMBER = pan;
    }

    // Aadhaar Number / CUSTUIN
    const aadhaar = (data.CUSTUIN || data.AADHAAR_NO || data.AADHAAR_NUMBER || data.AADHAAR || data.UID || '').toString().trim();
    if (aadhaar) {
      this.basicInfo['AADHAAR_NO_' + this.applicantNo] = aadhaar;
      this.aadhaarVerify.aadhar_history.AADHAAR_NUMBER = aadhaar;
    }

    // Mobile
    const rawMobile = (data.MOBILE || data.MOBILE_NO || data.MOBILE_NUMBER || data.MOBILENO || data.CONTACT_NO || data.PHONE || '').toString().trim();
    const digitsOnly = rawMobile.replace(/\D/g, '');
    if (digitsOnly.length === 10 && /^[6-9]/.test(digitsOnly)) {
      this.basicInfo['MOBILE_' + this.applicantNo] = digitsOnly;
    } else if (rawMobile && /^\d+$/.test(rawMobile)) {
      this.basicInfo['MOBILE_' + this.applicantNo] = rawMobile;
    } else {
      // Do not populate junk text like "CURRENT EX"
      this.basicInfo['MOBILE_' + this.applicantNo] = '';
    }

    // Gender
    let gender = (data.GENDER || data.SEX || '').toString().trim().toUpperCase();
    if (gender) {
      if (gender.startsWith('M')) gender = 'M';
      else if (gender.startsWith('F')) gender = 'F';
      else if (gender.startsWith('T')) gender = 'T';
      this.basicInfo['GENDER_' + this.applicantNo] = gender;
    }

    // Title / Salutation / Customer Type (normalized to title_master TITLEDESC)
    const title = data.TITLE || data.TITLEDESC || data.SALUTATION || data.CUSTOMER_TYPE;
    if (title) {
      this.basicInfo['CUSTOMER_TYPE_' + this.applicantNo] = this.normalizeTitle(title);
    }

    // First Name
    const firstName = data.FIRST_NAME || data.FIRSTNAME || data.F_NAME || data.FNAME || data.FIRST_NAME_M || data.CUST_FIRST_NAME || '';
    if (firstName) {
      this.basicInfo[
        this.applicantNo === 1
          ? 'PRIMARY_APPLICANT_FIRST_NAME'
          : 'APPLICANT' + this.applicantNo + '_FIRST_NAME'
      ] = String(firstName).trim();
    }

    // Middle Name
    const middleName = data.MIDDLE_NAME || data.MIDDLENAME || data.M_NAME || data.MNAME || data.MIDDLE_NAME_M || data.CUST_MIDDLE_NAME || '';
    if (middleName) {
      this.basicInfo[
        this.applicantNo === 1
          ? 'PRIMARY_APPLICANT_MIDDLE_NAME'
          : 'APPLICANT' + this.applicantNo + '_MIDDLE_NAME'
      ] = String(middleName).trim();
    }

    // Last Name
    const lastName = data.LAST_NAME || data.LASTNAME || data.L_NAME || data.LNAME || data.LAST_NAME_M || data.CUST_LAST_NAME || '';
    if (lastName) {
      this.basicInfo[
        this.applicantNo === 1
          ? 'PRIMARY_APPLICANT_LAST_NAME'
          : 'APPLICANT' + this.applicantNo + '_LAST_NAME'
      ] = String(lastName).trim();
    }

    // Date of Birth
    const dob = data.BIRTHDATE || data.DOB || data.DATE_OF_BIRTH || data.BIRTH_DATE || '';
    if (dob) {
      this.basicInfo['DOB_' + this.applicantNo] = this.convertDate(dob);
      this.calculateAge();
    } else if (this.applicantNo === 1 && String(data.MINOR || '').toUpperCase() === 'Y') {
      this.basicInfo.IS_MINOR = true;
      this.isMinor.emit(true);
    }

    // If Primary Applicant is Minor and CBS returns GUARDIANID, auto-trigger Guardian fetch
    if (this.applicantNo === 1) {
      const relMinor = this.cleanSearchVal(data.RELATION_WITH_MINOR || data.RELATIONWITHMINOR);
      if (relMinor) {
        this.basicInfo['RELATION_WITH_MINOR'] = relMinor;
      }
      const guardianId = this.cleanSearchVal(data.GUARDIAN_ID || data.GUARDIANID);
      if (guardianId) {
        this.basicInfo.IS_MINOR = true;
        this.isMinor.emit(true);
        this.basicInfo['IS_OLD_CUSTOMER_2'] = true;
        this.basicInfo['CUSTOMER_ID_2'] = guardianId;
        this.guardianCustomerId.emit(guardianId);
      }
    }

    // Issued Document Authority & Place of Issue (if provided by CBS)
    const docAuthority = this.cleanSearchVal(data.DOCUMENTS_AUTHORITY || data.IDDOCISSUAUTH);
    if (docAuthority) {
      this.basicInfo[this.applicantNo === 1 ? 'DOCUMENTS_AUTHORITY' : 'DOCUMENTS_AUTHORITY_' + this.applicantNo] = docAuthority;
    }
    const docPlace = this.cleanSearchVal(data.DOCUMENTS_ISSUE_PLACE || data.ISSUIDDOCPLACE);
    if (docPlace) {
      this.basicInfo[this.applicantNo === 1 ? 'DOCUMENTS_ISSUE_PLACE' : 'DOCUMENTS_ISSUE_PLACE_' + this.applicantNo] = docPlace;
    }

    // ID Proof & Address Proof (sync PAN / Driving License / Voter ID into Tab 1 too)
    // Live id_proof_master: '1'=VOTER, '2'=AADHAR, '4'=DL, '5'=PAN, '6'=PASSPORT
    const idProof = this.cleanSearchVal(data.ID_PROOF || data.IDTPROOFID || data.KCD_IDPROOF);
    const idProofNo = this.cleanSearchVal(data.ID_PROOF_NUMBER || data.IDTPROOFIDNO || data.KCD_IDIDNO).toUpperCase();
    if ((idProof === '4' || idProof === '3') && idProofNo && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(idProofNo)) {
      this.basicInfo['LICENSE_NO_' + this.applicantNo] = idProofNo;
      this.aadhaarVerify.license_history.LICENSE_NUMBER = idProofNo;
    } else if ((idProof === '1' || idProof === '7') && idProofNo && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(idProofNo)) {
      this.basicInfo['VOTER_ID_' + this.applicantNo] = idProofNo;
      this.aadhaarVerify.voter_history.EPIC_NO = idProofNo;
    } else if ((idProof === '5' || (idProof === '2' && /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(idProofNo))) && idProofNo && !pan) {
      const panKey = 'PAN_NUMBER' + (this.applicantNo > 1 ? this.applicantNo : '');
      this.basicInfo[panKey] = idProofNo;
      this.aadhaarVerify.pan_history.PAN_NUMBER = idProofNo;
    }

    // Collect Personal Information & Address fields (master primary IDs) for applicants_personal_details sync
    const cbsExtra: any = {};
    const email = this.cleanSearchVal(data.EMAIL_ID || data.REG_EMAILID || data.EMAILID || data.EMAIL).toLowerCase();
    if (email) cbsExtra.EMAIL_ID = email;

    const profession = this.cleanSearchVal(data.OCCUPATION || data.OCCUPATIONID);
    if (profession) cbsExtra.PROFESSION = profession;

    const riskCat = this.cleanSearchVal(data.RISKCAT || data.RISK_CATEGORY);
    if (riskCat) cbsExtra.RISK_CATEGORY = riskCat;

    const specialCat = this.cleanSearchVal(data.SPECIAL_CATEGORY || data.SPECIALCAT);
    if (specialCat) cbsExtra.SPECIAL_CATEGORY = specialCat;

    const religion = this.cleanSearchVal(data.RELIGION);
    if (religion) cbsExtra.RELIGION = religion;

    const caste = this.cleanSearchVal(data.CASTE);
    if (caste) cbsExtra.CASTE = caste;

    const marital = this.cleanSearchVal(data.MARITAL_STATUS || data.MARITALSTATUS).toUpperCase();
    if (marital === 'M' || marital === 'U') cbsExtra.MARITAL_STATUS = marital;

    const constitution = this.cleanSearchVal(data.CONSTITUTION || data.TYPEOFCUSTOMER || data.TYPE_OF_CUSTOMER);
    if (constitution) cbsExtra.CONSTITUTION = constitution;

    const fatherOrSpouse = this.cleanSearchVal(data.FATHER_OR_SPOUSE || data.FATHERSPOUSE).toUpperCase();
    if (fatherOrSpouse === 'F' || fatherOrSpouse === 'S') cbsExtra.FATHER_OR_SPOUSE = fatherOrSpouse;

    const fFirst = this.cleanSearchVal(data.F_OR_H_FIRST_NAME || data.FATHERFNM);
    if (fFirst) cbsExtra.F_OR_H_FIRST_NAME = fFirst;
    const fMiddle = this.cleanSearchVal(data.F_OR_H_MIDDLE_NAME || data.FATHERMNM);
    if (fMiddle) cbsExtra.F_OR_H_MIDDLE_NAME = fMiddle;
    const fLast = this.cleanSearchVal(data.F_OR_H_LAST_NAME || data.FATHERLNM);
    if (fLast) cbsExtra.F_OR_H_LAST_NAME = fLast;
    const fTitle = this.cleanSearchVal(data.FATHER_TITLE || data.FATHERTITLE);
    if (fTitle) cbsExtra.FATHER_TITLE = this.normalizeTitle(fTitle);

    const mFirst = this.cleanSearchVal(data.MOTHERS_NAME || data.MOTHERFNAME);
    if (mFirst) cbsExtra.MOTHERS_NAME = mFirst;
    const mMiddle = this.cleanSearchVal(data.MOTHERS_MIDDLE_NAME || data.MOTHERMNAME);
    if (mMiddle) cbsExtra.MOTHERS_MIDDLE_NAME = mMiddle;
    const mLast = this.cleanSearchVal(data.MOTHERS_LAST_NAME || data.MOTHERLNAME);
    if (mLast) cbsExtra.MOTHERS_LAST_NAME = mLast;
    const mTitle = this.cleanSearchVal(data.MOTHER_TITLE || data.MOTHERTITLE);
    if (mTitle) cbsExtra.MOTHER_TITLE = this.normalizeTitle(mTitle);

    if (idProof) cbsExtra.ID_PROOF = idProof;
    if (idProofNo) cbsExtra.ID_PROOF_NUMBER = idProofNo;

    const addrProof = this.cleanSearchVal(data.ADDRESS_PROOF || data.PROOFDETAILSID || data.KCD_ADDPROFF);
    if (addrProof) cbsExtra.PERMANENT_ADDRESS_PROOF = addrProof;
    const addrProofNo = this.cleanSearchVal(data.ADDRESS_PROOF_NUMBER || data.ADDPROOFIDNO || data.KCD_ADDIDNO);
    if (addrProofNo) cbsExtra.PERMANENT_ADDRESS_PROOF_NUMBER = addrProofNo;

    // Disability / Impairment Details (if provided by CBS)
    const typeOfDisability = this.cleanSearchVal(
      data.TYPE_OF_DISABILITY || data.IMP_TYPOFIMP || data.imp_typofimp || data.TYPEOFIMPAIRMENT
    );
    const disabilityPct = this.cleanSearchVal(
      data.DISABILITY_PERCENTAGE || data.IMP_PERCENTG || data.imp_percentg
    );
    const udidNo = this.cleanSearchVal(
      data.UDID_NO || data.IMP_UDIDNUMBR || data.imp_udidnumbr
    );
    const isDisabledFlag =
      data.IS_DISABLED == 1 ||
      data.IS_DISABLED === '1' ||
      data.IS_DISABLED === 'Y' ||
      data.IS_DISABLED === true ||
      data.IMP_DIFSTATUS == 1 ||
      data.IMP_DIFSTATUS === '1' ||
      data.IMP_DIFSTATUS === 'Y' ||
      data.imp_difstatus == 1 ||
      !!typeOfDisability;

    if (isDisabledFlag) {
      cbsExtra.IS_DISABLED = 1;
      if (typeOfDisability) cbsExtra.TYPE_OF_DISABILITY = typeOfDisability;
      if (disabilityPct) cbsExtra.DISABILITY_PERCENTAGE = disabilityPct;
      if (udidNo) cbsExtra.UDID_NO = udidNo;
    }

    // Addresses (already resolved to local master table primary IDs by backend)
    for (const prefix of ['PERMANENT', 'CURRENT', 'OFFICE']) {
      for (const level of ['STATE', 'DISTRICT', 'TALUKA', 'CITY', 'AREA']) {
        const val = data[`${prefix}_${level}`];
        if (val !== undefined && val !== null && Number(val) > 0) {
          cbsExtra[`${prefix}_${level}`] = Number(val);
        }
      }
      for (const txtField of ['PINCODE', 'ADDRESS', 'LANDMARK']) {
        const val = this.cleanSearchVal(data[`${prefix}_${txtField}`]);
        if (val) {
          cbsExtra[`${prefix}_${txtField}`] = val;
        }
      }
    }

    if (Object.keys(cbsExtra).length > 0) {
      this.basicInfo['CBS_APPLICANT_DATA_' + this.applicantNo] = cbsExtra;
    }

    const annualIncomeRaw = this.cleanSearchVal(data.ANNUAL_INCOME || data.ANNUALINCOME);
    const annualIncome = annualIncomeRaw ? annualIncomeRaw.replace(/[^0-9]/g, '') : '';
    if (annualIncome) {
      this.basicInfo['CBS_ANNUAL_INCOME_' + this.applicantNo] = annualIncome;
    } else {
      delete this.basicInfo['CBS_ANNUAL_INCOME_' + this.applicantNo];
    }

    // CBS KYC Images (Photo, ID Proof, Address Proof, Signature)
    const rawKycImgs = data.KYC_IMAGES || {};
    const kycImages: any = {};
    const photoImg = this.normalizeCbsImage(rawKycImgs.PHOTO || data.KCD_PHOTO || data.PHOTO_IMAGE);
    const idDocImg = this.normalizeCbsImage(rawKycImgs.ID_PROOF_IMAGE || data.KCD_IDDOCIMAGE);
    const addDocImg = this.normalizeCbsImage(rawKycImgs.ADDRESS_PROOF_IMAGE || data.KCD_ADDDOCIMAGE);
    const signImg = this.normalizeCbsImage(rawKycImgs.SIGN_IMAGE || rawKycImgs.SIGNATURE_IMAGE || data.SIGN_IMAGE || data.KCD_SIGN || data.KCD_SIGNIMAGE || data.SIGNATURE_IMAGE);
    if (photoImg) kycImages.PHOTO = photoImg;
    if (idDocImg) kycImages.ID_PROOF_IMAGE = idDocImg;
    if (addDocImg) kycImages.ADDRESS_PROOF_IMAGE = addDocImg;
    if (signImg) {
      kycImages.SIGN_IMAGE = signImg;
      kycImages.SIGNATURE_IMAGE = signImg;
    }

    if (Object.keys(kycImages).length > 0) {
      this.basicInfo['CBS_KYC_IMAGES_' + this.applicantNo] = kycImages;
    } else {
      delete this.basicInfo['CBS_KYC_IMAGES_' + this.applicantNo];
    }

    const existingProposalId = Number(this.basicInfo?.ID || this.APPLICANT_ID || 0);
    const hasBackendResolvedAddr =
      Number(cbsExtra.PERMANENT_STATE) > 0 ||
      Number(cbsExtra.CURRENT_STATE) > 0 ||
      Number(cbsExtra.OFFICE_STATE) > 0;

    if (!hasBackendResolvedAddr && data._RAW_ADDRESSES) {
      const addrPromise = this.api.resolveCbsAddresses(data._RAW_ADDRESSES).then((resolvedAddr) => {
        if (resolvedAddr && Object.keys(resolvedAddr).length > 0) {
          Object.assign(cbsExtra, resolvedAddr);
          this.basicInfo['CBS_APPLICANT_DATA_' + this.applicantNo] = cbsExtra;
        }
        delete this.basicInfo['CBS_ADDR_PROMISE_' + this.applicantNo];
        if (existingProposalId > 0 && (Object.keys(cbsExtra).length > 0 || annualIncome)) {
          return this.api.syncCbsApplicantDetails(existingProposalId, this.applicantNo, cbsExtra, annualIncome);
        }
        return Promise.resolve();
      });
      this.basicInfo['CBS_ADDR_PROMISE_' + this.applicantNo] = addrPromise;
    } else if (existingProposalId > 0 && (Object.keys(cbsExtra).length > 0 || annualIncome)) {
      this.api.syncCbsApplicantDetails(existingProposalId, this.applicantNo, cbsExtra, annualIncome);
    }

    if (existingProposalId > 0 && Object.keys(kycImages).length > 0) {
      this.api.syncCbsKycDocuments(existingProposalId, this.applicantNo, kycImages);
    }
  }

  convertDate(dateStr: any): string {
    if (!dateStr) return '';
    if (typeof dateStr !== 'string') {
      if (dateStr instanceof Date) {
        const day = String(dateStr.getDate()).padStart(2, '0');
        const month = String(dateStr.getMonth() + 1).padStart(2, '0');
        const year = dateStr.getFullYear();
        return `${day}/${month}/${year}`;
      }
      dateStr = String(dateStr);
    }

    dateStr = dateStr.trim().split(' ')[0].split('T')[0].replace(/[-.]/g, '/');
    const parts = dateStr.split('/').filter((p: any) => p.length > 0);

    if (parts.length === 3) {
      let [p1, p2, p3] = parts;
      if (p1.length === 4) {
        const year = p1;
        const month = p2.padStart(2, '0');
        const day = p3.padStart(2, '0');
        return `${day}/${month}/${year}`;
      }
      if (p3.length >= 4) {
        const day = p1.padStart(2, '0');
        const month = p2.padStart(2, '0');
        const year = p3.slice(0, 4);
        return `${day}/${month}/${year}`;
      }
    }
    return dateStr;
  }

  touchedFields: { [key: string]: boolean } = {};

  markFieldAsTouched(fieldName: string) {
    this.touchedFields[fieldName] = true;
  }

  markAllAsTouched() {
    this.touchedFields['FIRST_NAME'] = true;
    if (this.applicantNo === 1) {
      this.touchedFields['MIDDLE_NAME'] = true;
      this.touchedFields['LAST_NAME'] = true;
    }
  }

  onFieldBlur(fieldName: string) {
    this.touchedFields[fieldName] = true;
  }

  onFieldChange(fieldName: string) {
    // When the user enters data, field status updates dynamically
  }

  getFieldValue(fieldName: string): string {
    let key = '';
    if (this.applicantNo === 1) {
      if (fieldName === 'FIRST_NAME') key = 'PRIMARY_APPLICANT_FIRST_NAME';
      else if (fieldName === 'MIDDLE_NAME') key = 'PRIMARY_APPLICANT_MIDDLE_NAME';
      else if (fieldName === 'LAST_NAME') key = 'PRIMARY_APPLICANT_LAST_NAME';
    } else {
      if (fieldName === 'FIRST_NAME') key = `APPLICANT${this.applicantNo}_FIRST_NAME`;
      else if (fieldName === 'MIDDLE_NAME') key = `APPLICANT${this.applicantNo}_MIDDLE_NAME`;
      else if (fieldName === 'LAST_NAME') key = `APPLICANT${this.applicantNo}_LAST_NAME`;
    }
    const val = this.basicInfo ? this.basicInfo[key] : '';
    return val ? String(val) : '';
  }

  isFieldInvalid(fieldName: string): boolean {
    const isOld = this.basicInfo ? !!this.basicInfo['IS_OLD_CUSTOMER_' + this.applicantNo] : false;
    if (isOld) return false;

    const val = this.getFieldValue(fieldName);
    const isEmpty = !val || !val.trim();

    if (fieldName === 'FIRST_NAME') {
      return isEmpty;
    }
    if (this.applicantNo === 1 && (fieldName === 'MIDDLE_NAME' || fieldName === 'LAST_NAME')) {
      return isEmpty;
    }
    return false;
  }

  getValidationStatus(fieldName: string): '' | 'error' {
    if (!this.touchedFields[fieldName]) {
      return '';
    }
    return this.isFieldInvalid(fieldName) ? 'error' : '';
  }

  getErrorMessage(fieldName: string): string {
    if (fieldName === 'FIRST_NAME') {
      return 'First Name is mandatory.';
    }
    if (fieldName === 'MIDDLE_NAME') {
      return 'Middle Name is mandatory.';
    }
    if (fieldName === 'LAST_NAME') {
      return 'Last Name is mandatory.';
    }
    return '';
  }
}
