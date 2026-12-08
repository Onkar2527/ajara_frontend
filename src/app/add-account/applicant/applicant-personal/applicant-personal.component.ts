import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, lastValueFrom } from 'rxjs';
import { Aadhaar } from 'src/app/models/aadhaar';
import { dobFutureError } from 'src/app/models/dob';
import { PersonalInfo } from 'src/app/models/personal-info';
import { ApiService } from 'src/app/service/api.service';

@Component({
  selector: 'app-applicant-personal',
  templateUrl: './applicant-personal.component.html',
  styleUrls: ['./applicant-personal.component.css']
})
export class ApplicantPersonalComponent implements OnInit, OnChanges {
  @Input() personalInfo!: PersonalInfo;
  @Output() isMinor = new EventEmitter<boolean>();
  constructor(private api: ApiService, private message: NzNotificationService) { }

  loadOtpButton: boolean = false;
  loadVerificationButton: boolean = false;

  OTP: string = '';

  spinningAll: boolean = false;

  ngOnInit(): void {
    // this.getAllAddress();

    this.getMasters()
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['personalInfo'] && this.personalInfo) {
      if (this.personalInfo.RISK_CATEGORY === 'A' || !this.personalInfo.RISK_CATEGORY) {
        const trackId = (this.personalInfo as any)?.TRACK_ID;
        if (!trackId || trackId === 1) {
          this.personalInfo.RISK_CATEGORY = '';
        }
      }
      this.normalizePersonalFieldTypes();
      this.filterCaste();
      this.syncDisabilitySelection();
      this.getAddressDropDowns();
      this.getAadhaarData();
    }
  }

  normalizePersonalFieldTypes(): void {
    if (!this.personalInfo) return;
    const stringCodeKeys = [
      'PROFESSION', 'RISK_CATEGORY', 'SPECIAL_CATEGORY', 'RELIGION', 'CASTE',
      'ID_PROOF', 'PERMANENT_ADDRESS_PROOF', 'FATHER_TITLE', 'MOTHER_TITLE', 'CONSTITUTION',
      'TYPE_OF_DISABILITY'
    ];
    for (const key of stringCodeKeys) {
      const val = (this.personalInfo as any)[key];
      if (val !== undefined && val !== null && val !== '') {
        (this.personalInfo as any)[key] = String(val).trim();
      }
    }
    const rawDisabled: any = this.personalInfo.IS_DISABLED;
    this.personalInfo.IS_DISABLED = (
      rawDisabled === true ||
      rawDisabled === 1 ||
      rawDisabled === '1' ||
      rawDisabled === 'Y' ||
      rawDisabled === 'y' ||
      rawDisabled === 'true'
    );
    const rawPct: any = this.personalInfo.DISABILITY_PERCENTAGE;
    if (rawPct !== undefined && rawPct !== null && rawPct !== '' && !isNaN(Number(rawPct))) {
      this.personalInfo.DISABILITY_PERCENTAGE = Number(rawPct);
    } else {
      this.personalInfo.DISABILITY_PERCENTAGE = null;
    }
    const rawUdid: any = this.personalInfo.UDID_NO;
    this.personalInfo.UDID_NO =
      rawUdid !== undefined && rawUdid !== null && String(rawUdid).trim().toLowerCase() !== 'null'
        ? String(rawUdid).trim()
        : '';
    const addrIdKeys = [
      'CURRENT_STATE', 'CURRENT_DISTRICT', 'CURRENT_TALUKA', 'CURRENT_CITY', 'CURRENT_AREA',
      'PERMANENT_STATE', 'PERMANENT_DISTRICT', 'PERMANENT_TALUKA', 'PERMANENT_CITY', 'PERMANENT_AREA',
      'OFFICE_STATE', 'OFFICE_DISTRICT', 'OFFICE_TALUKA', 'OFFICE_CITY', 'OFFICE_AREA'
    ];
    for (const key of addrIdKeys) {
      const val = (this.personalInfo as any)[key];
      const num = Number(val);
      (this.personalInfo as any)[key] = (val !== undefined && val !== null && val !== '' && !isNaN(num) && num > 0) ? num : null;
    }
  }

  onMinorChange(isMinor: boolean) {
    this.isMinor.emit(isMinor);
  }

  //masters 

  MASTERS = [
    { id: 3, data: <any>[], name: "occupation" },
    { id: 4, data: <any>[], name: "address proof" },
    { id: 5, data: <any>[], name: "id proof" },
    { id: 6, data: <any>[], name: "risk category" },
    { id: 13, data: <any>[], name: "state" },
    { id: 14, data: <any>[], name: "district" },
    { id: 15, data: <any>[], name: "taluka" },
    { id: 16, data: <any>[], name: "city" },
    { id: 17, data: <any>[], name: "area" },
    { id: 19, data: <any>[], name: "constitution" },
    { id: 8, data: <any>[], name: "religion" },
    { id: 9, data: <any>[], name: "caste" },
    { id: 2, data: <any>[], name: "title" },
    { id: 7, data: <any>[], name: "special category" },
    { id: 26, data: <any>[], name: "disability type" }
  ]

  getAddressDropDowns() {
    this.getStateC();
    this.filterDistrictC();
    this.filterTalukaC();
    this.filterCityC();
    this.filterAreaC();


    this.getStateP();
    this.filterDistrictP();
    this.filterTalukaP();
    this.filterCityP();
    this.filterAreaP();

    this.getStateO();
    this.filterDistrictO();
    this.filterTalukaO();
    this.filterCityO();
    this.filterAreaO();
  }

  async getStateCode(id: number) {
    if (!id || Number(id) <= 0) return 0;

    let filter = ` AND ID = ${id}`;

    let res = await lastValueFrom(this.api.getMasters(13, filter));

    if (res['code'] == 200 && res['data'].length > 0) {
      return res['data'][0].STATEID;
    }
    else {
      return 0;
    }
  }

  async getDistCode(id: number) {
    if (!id || Number(id) <= 0) return 0;
    // let distArr = this.MASTERS[19].data.filter((val: any) => val.ID == id);
    // if (distArr.length > 0) {
    //   return distArr[0].DISTRICTID;
    // }
    // else {
    //   return 0;
    // }

    let filter = ` AND ID = ${id}`;

    let res = await lastValueFrom(this.api.getMasters(14, filter));

    if (res['code'] == 200 && res['data'].length > 0) {
      return res['data'][0].DISTRICTID;
    }
    else {
      return 0;
    }
  }

  async getTalukaCode(id: number) {
    if (!id || Number(id) <= 0) return 0;
    // let talArr = this.MASTERS[20].data.filter((val: any) => val.ID == id);
    // if (talArr.length > 0) {
    //   return talArr[0].TALUKAID;
    // }
    // else {
    //   return 0;
    // }

    let filter = ` AND ID = ${id}`;

    let res = await lastValueFrom(this.api.getMasters(15, filter));

    if (res['code'] == 200 && res['data'].length > 0) {
      return res['data'][0].TALUKAID;
    }
    else {
      return 0;
    }

  }

  async getCityCode(id: number) {
    if (!id || Number(id) <= 0) return 0;
    // let cityArr = this.MASTERS[21].data.filter((val: any) => val.ID == id);
    // if (cityArr.length > 0) {
    //   return cityArr[0].CITYID;
    // }
    // else {
    //   return 0;
    // }

    let filter = ` AND ID = ${id}`;

    let res = await lastValueFrom(this.api.getMasters(16, filter));

    if (res['code'] == 200 && res['data'].length > 0) {
      return res['data'][0].CITYID;
    }
    else {
      return 0;
    }

  }

  addressMaster = {
    current_state: {
      data: <any>[], loading: false
    },
    current_dist: {
      data: <any>[], loading: false
    },
    current_taluka: {
      data: <any>[], loading: false
    },
    current_city: {
      data: <any>[], loading: false
    },
    current_area: {
      data: <any>[], loading: false
    },


    permanent_state: {
      data: <any>[], loading: false
    },
    permanent_dist: {
      data: <any>[], loading: false
    },
    permanent_taluka: {
      data: <any>[], loading: false
    },
    permanent_city: {
      data: <any>[], loading: false
    },
    permanent_area: {
      data: <any>[], loading: false
    },


    office_state: {
      data: <any>[], loading: false
    },
    office_dist: {
      data: <any>[], loading: false
    },
    office_taluka: {
      data: <any>[], loading: false
    },
    office_city: {
      data: <any>[], loading: false
    },
    office_area: {
      data: <any>[], loading: false
    }
  }

  getStateC() {
    this.addressMaster.current_state.loading = true;
    this.api.getMasters(13).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.current_state.data = res['data'];
          this.addressMaster.current_state.loading = false;
        }
        else {
          this.addressMaster.current_state.loading = false;
        }
      },
      error: () => {
        this.addressMaster.current_state.loading = false;
      }
    })
  }

  async filterDistrictC() {
    // this.MASTERS[5].data = this.MASTERS[19].data.filter((val: any) => {
    //   return await this.getStateCode(this.personalInfo.CURRENT_STATE) == val.STATEID;
    // })
    this.addressMaster.current_dist.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.CURRENT_STATE)}`;

    this.api.getMasters(14, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.current_dist.data = res['data'];
          this.addressMaster.current_dist.loading = false;
        }
        else {
          this.addressMaster.current_dist.loading = false;
        }
      },
      error: () => {
        this.addressMaster.current_dist.loading = false;
      }
    })

  }

  async filterTalukaC() {
    // this.MASTERS[6].data = this.MASTERS[20].data.filter((val: any) => {
    //   return (await this.getStateCode(this.personalInfo.CURRENT_STATE) == val.STATEID) && (await this.getDistCode(this.personalInfo.CURRENT_DISTRICT) == val.DISTRICTID);
    // })

    this.addressMaster.current_taluka.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.CURRENT_STATE)} AND DISTRICTID = ${await this.getDistCode(this.personalInfo.CURRENT_DISTRICT)}`;

    this.api.getMasters(15, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.current_taluka.data = res['data'];
          this.addressMaster.current_taluka.loading = false;
        }
        else {
          this.addressMaster.current_taluka.loading = false;
        }
      },
      error: () => {
        this.addressMaster.current_taluka.loading = false;
      }
    })

  }

  async filterCityC() {
    // this.MASTERS[7].data = this.MASTERS[21].data.filter((val: any) => {
    //   return (await this.getStateCode(this.personalInfo.CURRENT_STATE) == val.STATEID) &&
    //     (await this.getDistCode(this.personalInfo.CURRENT_DISTRICT) == val.DISTRICTID) &&
    //     (await this.getTalukaCode(this.personalInfo.CURRENT_TALUKA) == val.TALUKAID);
    // })

    this.addressMaster.current_city.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.CURRENT_STATE)}  AND DISTRICTID = ${await this.getDistCode(this.personalInfo.CURRENT_DISTRICT)}  AND TALUKAID = ${await this.getTalukaCode(this.personalInfo.CURRENT_TALUKA)}`;

    this.api.getMasters(16, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.current_city.data = res['data'];
          this.addressMaster.current_city.loading = false;
        }
        else {
          this.addressMaster.current_city.loading = false;
        }
      },
      error: () => {
        this.addressMaster.current_city.loading = false;
      }
    });

  }

  async filterAreaC() {
    // this.MASTERS[8].data = this.MASTERS[22].data.filter((val: any) => {
    //   return (await this.getStateCode(this.personalInfo.CURRENT_STATE) == val.STATEID) &&
    //     (await this.getDistCode(this.personalInfo.CURRENT_DISTRICT) == val.DISTRICTID) &&
    //     (await this.getTalukaCode(this.personalInfo.CURRENT_TALUKA) == val.TALUKAID) &&
    //     (await this.getCityCode(this.personalInfo.CURRENT_CITY) == val.CITYID);
    // })

    this.addressMaster.current_area.loading = true;
    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.CURRENT_STATE)}  AND DISTRICTID = ${await this.getDistCode(this.personalInfo.CURRENT_DISTRICT)}   AND TALUKAID = ${await this.getTalukaCode(this.personalInfo.CURRENT_TALUKA)}  AND CITYID = ${await this.getCityCode(this.personalInfo.CURRENT_CITY)}`;

    this.api.getMasters(17, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.current_area.data = res['data'];
          this.addressMaster.current_area.loading = false;
        }
        else {
          this.addressMaster.current_area.loading = false;
        }
      },
      error: () => {
        this.addressMaster.current_area.loading = false;
      }
    });

  }

  getStateP() {
    this.addressMaster.permanent_state.loading = true;
    this.api.getMasters(13).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.permanent_state.data = res['data'];
          this.addressMaster.permanent_state.loading = false;
        }
        else {
          this.addressMaster.permanent_state.loading = false;
        }
      },
      error: () => {
        this.addressMaster.permanent_state.loading = false;
      }
    })
  }

  async filterDistrictP() {
    // console.log("State ID", await this.getStateCode(this.personalInfo.PERMANENT_STATE))
    // this.MASTERS[14].data = this.MASTERS[19].data.filter((val: any) => {
    //   console.log(val);
    //   return await this.getStateCode(this.personalInfo.PERMANENT_STATE) == val.STATEID;
    // })

    // console.log("district list", this.MASTERS[14].data);

    this.addressMaster.permanent_dist.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.PERMANENT_STATE)}`;

    this.api.getMasters(14, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.permanent_dist.data = res['data'];
          this.addressMaster.permanent_dist.loading = false;
        }
        else {
          this.addressMaster.permanent_dist.loading = false;
        }
      },
      error: () => {
        this.addressMaster.permanent_dist.loading = false;
      }
    })

  }

  async filterTalukaP() {
    // this.MASTERS[15].data = this.MASTERS[20].data.filter((val: any) => {
    //   return (await this.getStateCode(this.personalInfo.PERMANENT_STATE) == val.STATEID) &&
    //     (await this.getDistCode(this.personalInfo.PERMANENT_DISTRICT) == val.DISTRICTID);
    // })

    this.addressMaster.permanent_taluka.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.PERMANENT_STATE)} AND DISTRICTID = ${await this.getDistCode(this.personalInfo.PERMANENT_DISTRICT)}`;

    this.api.getMasters(15, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.permanent_taluka.data = res['data'];
          this.addressMaster.permanent_taluka.loading = false;
        }
        else {
          this.addressMaster.permanent_taluka.loading = false;
        }
      },
      error: () => {
        this.addressMaster.permanent_taluka.loading = false;
      }
    })

  }

  async filterCityP() {
    // this.MASTERS[16].data = this.MASTERS[21].data.filter((val: any) => {
    //   return (await this.getStateCode(this.personalInfo.PERMANENT_STATE) == val.STATEID) &&
    //     (await this.getDistCode(this.personalInfo.PERMANENT_DISTRICT) == val.DISTRICTID) &&
    //     (await this.getTalukaCode(this.personalInfo.PERMANENT_TALUKA) == val.TALUKAID);
    // })
    this.addressMaster.permanent_city.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.PERMANENT_STATE)}  AND DISTRICTID = ${await this.getDistCode(this.personalInfo.PERMANENT_DISTRICT)}  AND TALUKAID = ${await this.getTalukaCode(this.personalInfo.PERMANENT_TALUKA)}`;

    this.api.getMasters(16, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.permanent_city.data = res['data'];
          this.addressMaster.permanent_city.loading = false;
        }
        else {
          this.addressMaster.permanent_city.loading = false;
        }
      },
      error: () => {
        this.addressMaster.permanent_city.loading = false;
      }
    });
  }

  async filterAreaP() {
    // this.MASTERS[17].data = this.MASTERS[22].data.filter((val: any) => {
    //   return (await this.getStateCode(this.personalInfo.PERMANENT_STATE) == val.STATEID) &&
    //     (await this.getDistCode(this.personalInfo.PERMANENT_DISTRICT) == val.DISTRICTID) &&
    //     (await this.getTalukaCode(this.personalInfo.PERMANENT_TALUKA) == val.TALUKAID) &&
    //     (await this.getCityCode(this.personalInfo.PERMANENT_CITY) == val.CITYID);
    // })

    this.addressMaster.permanent_area.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.PERMANENT_STATE)}  AND DISTRICTID = ${await this.getDistCode(this.personalInfo.PERMANENT_DISTRICT)}   AND TALUKAID = ${await this.getTalukaCode(this.personalInfo.PERMANENT_TALUKA)}  AND CITYID = ${await this.getCityCode(this.personalInfo.PERMANENT_CITY)}`;

    this.api.getMasters(17, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.permanent_area.data = res['data'];
          this.addressMaster.permanent_area.loading = false;
        }
        else {
          this.addressMaster.permanent_area.loading = false;
        }
      },
      error: () => {
        this.addressMaster.permanent_area.loading = false;
      }
    });
  }

  getStateO() {
    this.addressMaster.office_state.loading = true;
    this.api.getMasters(13).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.office_state.data = res['data'];
          this.addressMaster.office_state.loading = false;
        }
        else {
          this.addressMaster.office_state.loading = false;
        }
      },
      error: () => {
        this.addressMaster.office_state.loading = false;
      }
    })
  }

  async filterDistrictO() {
    this.addressMaster.office_dist.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.OFFICE_STATE)}`;

    this.api.getMasters(14, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.office_dist.data = res['data'];
          this.addressMaster.office_dist.loading = false;
        }
        else {
          this.addressMaster.office_dist.loading = false;
        }
      },
      error: () => {
        this.addressMaster.office_dist.loading = false;
      }
    })
  }

  async filterTalukaO() {
    this.addressMaster.office_taluka.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.OFFICE_STATE)} AND DISTRICTID = ${await this.getDistCode(this.personalInfo.OFFICE_DISTRICT)}`;

    this.api.getMasters(15, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.office_taluka.data = res['data'];
          this.addressMaster.office_taluka.loading = false;
        }
        else {
          this.addressMaster.office_taluka.loading = false;
        }
      },
      error: () => {
        this.addressMaster.office_taluka.loading = false;
      }
    })
  }

  async filterCityO() {
    this.addressMaster.office_city.loading = true;

    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.OFFICE_STATE)}  AND DISTRICTID = ${await this.getDistCode(this.personalInfo.OFFICE_DISTRICT)}  AND TALUKAID = ${await this.getTalukaCode(this.personalInfo.OFFICE_TALUKA)}`;

    this.api.getMasters(16, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.office_city.data = res['data'];
          this.addressMaster.office_city.loading = false;
        }
        else {
          this.addressMaster.office_city.loading = false;
        }
      },
      error: () => {
        this.addressMaster.office_city.loading = false;
      }
    });
  }

  async filterAreaO() {
    this.addressMaster.office_area.loading = true;
    let filter = ` AND STATEID = ${await this.getStateCode(this.personalInfo.OFFICE_STATE)}  AND DISTRICTID = ${await this.getDistCode(this.personalInfo.OFFICE_DISTRICT)}   AND TALUKAID = ${await this.getTalukaCode(this.personalInfo.OFFICE_TALUKA)}  AND CITYID = ${await this.getCityCode(this.personalInfo.OFFICE_CITY)}`;

    this.api.getMasters(17, filter).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.addressMaster.office_area.data = res['data'];
          this.addressMaster.office_area.loading = false;
        }
        else {
          this.addressMaster.office_area.loading = false;
        }
      },
      error: () => {
        this.addressMaster.office_area.loading = false;
      }
    });
  }


  async getMasters() {

    this.spinningAll = true;

    const tasks = this.MASTERS.map(async (master) => {
      if (!([13, 14, 15, 16, 17].includes(master.id))) {
        try {
          const result = await lastValueFrom(this.api.getMasters(master.id));
          if (result['code'] == 200 && Array.isArray(result['data']) && result['data'].length > 0) {
            master.data = result['data'];
          }
        } catch (err) {
          console.error(`Failed to load master ${master.id} (${master.name}):`, err);
        }
      }
    });

    await Promise.allSettled(tasks);

    this.checkForAadhaarID();
    this.checkForAadharAddress();
    this.filterCaste();
    this.syncDisabilitySelection();

    this.spinningAll = false;

    console.log('MASTERS', this.MASTERS);

  }

  CasteList: any[] = []

  filterCaste() {
    let rel_id = this.personalInfo.RELIGION;
    this.CasteList = this.MASTERS[11].data.filter((value: any) => value.CST_RELGCD == rel_id);

  }


  mendetory_all = [
    { field: 'RISK_CATEGORY', message: "Risk Category" },
    { field: 'BLOOD_TYPE', message: 'Blood Type' },

    { field: 'FIRST_NAME', message: "Applicant First Name" },
    { field: 'MIDDLE_NAME', message: "Applicant Middle Name" },
    { field: 'LAST_NAME', message: "Applicant Last Name" },

    { field: 'F_OR_H_FIRST_NAME', message: "Father / Husband First Name" },
    { field: 'F_OR_H_MIDDLE_NAME', message: "Father / Husband Middle Name" },
    { field: 'F_OR_H_LAST_NAME', message: "Father / Husband Last Name" },

    { field: 'MOTHERS_NAME', message: "Mother's First Name" },
    { field: 'MOTHERS_MIDDLE_NAME', message: "Mother's Middle Name" },
    { field: 'MOTHERS_LAST_NAME', message: "Mother's Last Name" },

    { field: 'DATE_OF_BIRTH', message: "Date of Birth" },

    { field: 'NATIONALITY', message: "Nationality" },

    { field: 'GENDER', message: "Gender" },

    { field: 'CURRENT_ADDRESS', message: "Current Address Flat No, Name of Building" },
    { field: 'CURRENT_CITY', message: "Current Address City / Village" },
    { field: 'CURRENT_TALUKA', message: "Current Address Taluka" },
    { field: 'CURRENT_DISTRICT', message: "Current Address District" },
    { field: 'CURRENT_LANDMARK', message: "Current Address Road, Area Name" },
    { field: 'CURRENT_STATE', message: "Current Address State" },
    { field: 'CURRENT_PINCODE', message: "Current Address Pincode" },

    { field: 'MOBILE_NUMBER', message: "Mobile Number 1" },

    { field: 'EMAIL_ID', message: "Email ID" },

    { field: 'RELIGION', message: "Religion" },

    { field: 'CASTE', message: "Caste" },

    { field: 'ID_PROOF', message: "Identity Proof" },

    { field: 'ID_PROOF_NUMBER', message: "Identity Proof Number" },
    { field: 'PERMANENT_ADDRESS_PROOF', message: "Proof of Permanent Address" },
    { field: 'PERMANENT_ADDRESS_PROOF_NUMBER', message: "Address Proof Number" },


    { field: 'CURRENT_AREA', message: "Current Area" },

    { field: 'CONSTITUTION', message: "Constitution" },

    { field: 'PROFESSION', message: "Profession" }

  ]

  mendetory_religion = [
    { field: 'OTHER_RELIGION', message: "Other Religion" }
  ]

  mendentory_cast = [
    { field: 'OTHER_CASTE', message: "Other Caste" }
  ]

  mendentory_minor = [
    // { field: 'GUARDIAN_NAME', message: "Name of the Guardian" },
    // { field: 'GUARDIAN_RELATION', message: "Relationship with minor" },
    // { field: 'GUARDIAN_PAN', message: "Guardian's PAN number" }
  ]

  optionList = [
    {
      label: 'Indian',
      value: 'A'
    }
  ]

  addressList = [
    {
      label: '',
      value: ''
    }
  ]

  relationList = [
    {
      label: 'Father',
      value: 'A',
    },
    {
      label: 'Mother',
      value: 'B',
    },
    {
      label: 'Brother',
      value: 'C',
    },
    {
      label: 'Sister',
      value: 'D',
    },
    {
      label: 'Son',
      value: 'E',
    },
    {
      label: 'Daughter',
      value: 'F',
    },
    {
      label: 'Husband',
      value: 'G',
    },

    {
      label: 'Wife',
      value: 'H',
    }
  ]

  //Address Module

  STATE_LIST: ADDRESS_STATE[] = [];
  PERMANENT_DISTRICT_LIST: ADDRESS_DISTRICT[] = [];
  PERMANENT_TALUKA_LIST: ADDRESS_TALUKA[] = [];
  PERMANENT_VILLAGE_LIST: ADDRESS_VILLAGE[] = [];

  CURRENT_DISTRICT_LIST: ADDRESS_DISTRICT[] = [];
  CURRENT_TALUKA_LIST: ADDRESS_TALUKA[] = [];
  CURRENT_VILLAGE_LIST: ADDRESS_VILLAGE[] = [];


  state_loading: boolean = false;
  permanent_district_loading: boolean = false;
  permanent_taluka_loading: boolean = false;
  permanent_village_loading: boolean = false;

  current_district_loading: boolean = false;
  current_taluka_loading: boolean = false;
  current_village_loading: boolean = false;

  getStateList() {
    this.state_loading = true;
    this.api.getState().subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          this.state_loading = false;
          this.STATE_LIST = res['data'];
        }
        else {
          this.state_loading = false;
        }
      },
      error: () => {
        this.state_loading = false;
      }
    })
  }

  changeDistrictLoadingStatus(address_type: 'P' | 'C', value: boolean = false) {
    switch (address_type) {
      case 'P':
        this.permanent_district_loading = value;
        break;

      case 'C':
        this.current_district_loading = value;
        break;
    }
  }

  getDistrictList(address_type: 'P' | 'C') { // 'P' is permanet address and 'C' is Current Address
    let state_name = '';

    this.changeDistrictLoadingStatus(address_type, true);

    switch (address_type) {
      case 'P':
        state_name = this.personalInfo.PERMANENT_STATE;
        break;

      case 'C':
        state_name = this.personalInfo.CURRENT_STATE;
        break;
    }

    this.api.getDistrict(state_name).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {

          switch (address_type) {
            case 'P':
              this.PERMANENT_DISTRICT_LIST = res['data'];
              break;

            case 'C':
              this.CURRENT_DISTRICT_LIST = res['data'];
              break;
          }

          this.changeDistrictLoadingStatus(address_type);

        }
        else {
          this.changeDistrictLoadingStatus(address_type);
        }
      },
      error: () => {
        this.changeDistrictLoadingStatus(address_type);
      }
    })

  }

  changeTalukaLoadingStatus(address_type: 'P' | 'C', value: boolean = false) {
    switch (address_type) {
      case 'P':
        this.permanent_taluka_loading = value;
        break;

      case 'C':
        this.current_taluka_loading = value;
        break;
    }
  }

  getTalukaList(address_type: 'P' | 'C') {
    this.changeTalukaLoadingStatus(address_type, true);

    let district_name = address_type == 'P' ? this.personalInfo.PERMANENT_DISTRICT : this.personalInfo.CURRENT_DISTRICT;

    this.api.getTaluka(district_name).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {
          switch (address_type) {
            case 'P':
              this.PERMANENT_TALUKA_LIST = res['data'];
              break;

            case 'C':
              this.CURRENT_TALUKA_LIST = res['data'];
              break;
          }
          this.changeTalukaLoadingStatus(address_type, false);

        }
        else {
          this.changeTalukaLoadingStatus(address_type, false);
        }
      },
      error: () => {
        this.changeTalukaLoadingStatus(address_type, false);
      }
    })
  }

  changeVillageLoadingStatus(address_type: 'P' | 'C', value: boolean = false) {
    switch (address_type) {
      case 'P':
        this.permanent_village_loading = value;
        break;

      case 'C':
        this.current_village_loading = value;
        break;
    }
  }

  getVillageList(address_type: 'P' | 'C') {
    this.changeVillageLoadingStatus(address_type, true);

    let taluka_list = address_type == 'P' ? this.personalInfo.PERMANENT_TALUKA : this.personalInfo.CURRENT_TALUKA;

    this.api.getVillage(taluka_list).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {

          switch (address_type) {
            case 'P':
              this.PERMANENT_VILLAGE_LIST = res['data'];
              break;

            case 'C':
              this.CURRENT_VILLAGE_LIST = res['data'];
              break;
          }
          this.changeVillageLoadingStatus(address_type, false);
        }
        else {
          this.changeVillageLoadingStatus(address_type, false);
        }
      },
      error: () => {
        this.changeVillageLoadingStatus(address_type, false);
      }
    })

  }

  getAllAddress() {
    this.getStateList();
    this.getDistrictList('P');
    this.getTalukaList('P');
    this.getVillageList('P');
    this.getDistrictList('C');
    this.getTalukaList('C');
    this.getVillageList('C');
  }

  //Address Module

  getApplicantPersonal() {

  }

  copyClick() {
    this.personalInfo.CURRENT_ADDRESS = this.personalInfo.PERMANENT_ADDRESS;
    this.personalInfo.CURRENT_CITY = this.personalInfo.PERMANENT_CITY;
    this.personalInfo.CURRENT_TALUKA = this.personalInfo.PERMANENT_TALUKA;
    this.personalInfo.CURRENT_DISTRICT = this.personalInfo.PERMANENT_DISTRICT;
    this.personalInfo.CURRENT_LANDMARK = this.personalInfo.PERMANENT_LANDMARK;
    this.personalInfo.CURRENT_STATE = this.personalInfo.PERMANENT_STATE;
    this.personalInfo.CURRENT_PINCODE = this.personalInfo.PERMANENT_PINCODE;
    this.personalInfo.CURRENT_AREA = this.personalInfo.PERMANENT_AREA;

    this.getAddressDropDowns();
    // this.getAllAddress();
  }

  copyCurrentToPermanent() {
    this.personalInfo.PERMANENT_ADDRESS = this.personalInfo.CURRENT_ADDRESS;
    this.personalInfo.PERMANENT_CITY = this.personalInfo.CURRENT_CITY;
    this.personalInfo.PERMANENT_TALUKA = this.personalInfo.CURRENT_TALUKA;
    this.personalInfo.PERMANENT_DISTRICT = this.personalInfo.CURRENT_DISTRICT;
    this.personalInfo.PERMANENT_LANDMARK = this.personalInfo.CURRENT_LANDMARK;
    this.personalInfo.PERMANENT_STATE = this.personalInfo.CURRENT_STATE;
    this.personalInfo.PERMANENT_PINCODE = this.personalInfo.CURRENT_PINCODE;
    this.personalInfo.PERMANENT_AREA = this.personalInfo.CURRENT_AREA;

    this.getAddressDropDowns();
  }

  convertToString() {
    this.personalInfo.CURRENT_AREA = this.personalInfo.CURRENT_AREA.toString()
    this.personalInfo.PERMANENT_AREA = this.personalInfo.PERMANENT_AREA.toString()
    this.personalInfo.CURRENT_CITY = this.personalInfo.CURRENT_CITY.toString()
    this.personalInfo.PERMANENT_CITY = this.personalInfo.PERMANENT_CITY.toString()
    this.personalInfo.CURRENT_TALUKA = this.personalInfo.CURRENT_TALUKA.toString()
    this.personalInfo.PERMANENT_TALUKA = this.personalInfo.PERMANENT_TALUKA.toString()
    this.personalInfo.CURRENT_DISTRICT = this.personalInfo.CURRENT_DISTRICT.toString()
    this.personalInfo.PERMANENT_DISTRICT = this.personalInfo.PERMANENT_DISTRICT.toString()
    this.personalInfo.CURRENT_STATE = this.personalInfo.CURRENT_STATE.toString()
    this.personalInfo.PERMANENT_STATE = this.personalInfo.PERMANENT_STATE.toString()

    this.personalInfo.OFFICE_AREA = this.personalInfo.OFFICE_AREA.toString()
    this.personalInfo.OFFICE_CITY = this.personalInfo.OFFICE_CITY.toString()
    this.personalInfo.OFFICE_TALUKA = this.personalInfo.OFFICE_TALUKA.toString()
    this.personalInfo.OFFICE_DISTRICT = this.personalInfo.OFFICE_DISTRICT.toString()
    this.personalInfo.OFFICE_STATE = this.personalInfo.OFFICE_STATE.toString()
  }

  convertToNumber() {
    this.personalInfo.CURRENT_AREA = Number(this.personalInfo.CURRENT_AREA)
    this.personalInfo.PERMANENT_AREA = Number(this.personalInfo.PERMANENT_AREA)
    this.personalInfo.CURRENT_CITY = Number(this.personalInfo.CURRENT_CITY)
    this.personalInfo.PERMANENT_CITY = Number(this.personalInfo.PERMANENT_CITY)
    this.personalInfo.CURRENT_TALUKA = Number(this.personalInfo.CURRENT_TALUKA)
    this.personalInfo.PERMANENT_TALUKA = Number(this.personalInfo.PERMANENT_TALUKA)
    this.personalInfo.CURRENT_DISTRICT = Number(this.personalInfo.CURRENT_DISTRICT)
    this.personalInfo.PERMANENT_DISTRICT = Number(this.personalInfo.PERMANENT_DISTRICT)
    this.personalInfo.CURRENT_STATE = Number(this.personalInfo.CURRENT_STATE)
    this.personalInfo.PERMANENT_STATE = Number(this.personalInfo.PERMANENT_STATE)

    this.personalInfo.OFFICE_AREA = Number(this.personalInfo.OFFICE_AREA)
    this.personalInfo.OFFICE_CITY = Number(this.personalInfo.OFFICE_CITY)
    this.personalInfo.OFFICE_TALUKA = Number(this.personalInfo.OFFICE_TALUKA)
    this.personalInfo.OFFICE_DISTRICT = Number(this.personalInfo.OFFICE_DISTRICT)
    this.personalInfo.OFFICE_STATE = Number(this.personalInfo.OFFICE_STATE)
  }


  save() {
    let personal: Subject<any> = new Subject();

    let isOk = true;

    if (!this.personalInfo.SOURCE_OF_FUNDS) {
      this.personalInfo.SOURCE_OF_FUNDS = ' ';
    }

    for (let field of this.mendetory_all) {
      const val = this.personalInfo[field.field as keyof PersonalInfo];
      if (val === null || val === undefined || (typeof val === 'string' && !val.trim()) || val === '') {
        this.message.error(`${field.message} is Mandatory`, '');
        isOk = false;
      }
    }

    const dobError = dobFutureError(this.personalInfo.DATE_OF_BIRTH);
    if (dobError) {
      this.message.error(dobError, '');
      isOk = false;
    }

    const mobileRegex = /^[6-9]\d{9}$/;
    if (this.personalInfo.MOBILE_NUMBER && !mobileRegex.test(this.personalInfo.MOBILE_NUMBER)) {
      this.message.error("Mobile Number 1 is invalid. It must be a 10-digit number starting with 6, 7, 8 or 9.", '');
      isOk = false;
    }
    if (this.personalInfo.MOBILE_NUMBER_2 && !mobileRegex.test(this.personalInfo.MOBILE_NUMBER_2)) {
      this.message.error("Mobile Number 2 is invalid. It must be a 10-digit number starting with 6, 7, 8 or 9.", '');
      isOk = false;
    }

    if (this.personalInfo.EMAIL_ID && /[A-Z]/.test(this.personalInfo.EMAIL_ID)) {
      this.message.error("Email ID cannot contain uppercase letters. Please use lowercase letters only.", '');
      isOk = false;
    } else {
      const emailRegex = /^[a-z0-9]+@[a-z0-9.-]+\.(com|in|co\.in|org|net|co)$/;
      if (this.personalInfo.EMAIL_ID && !emailRegex.test(this.personalInfo.EMAIL_ID)) {
        this.message.error("Email ID is invalid. Username must contain only lowercase letters and numbers, and domain must end with .com, .in, .co.in, .org, .net, or .co (e.g. example123@gmail.com).", '');
        isOk = false;
      }
    }

    // Validate Identity Proof against selected document type
    if (this.personalInfo.ID_PROOF && this.personalInfo.ID_PROOF_NUMBER) {
      const idDesc = this.getIdProofDesc();
      const idValidation = this.validateDocumentNumber(idDesc, this.personalInfo.ID_PROOF_NUMBER);
      if (!idValidation.isValid) {
        this.message.error(idValidation.message, '');
        isOk = false;
      }
    }

    // Validate Permanent Address Proof against selected document type
    if (this.personalInfo.PERMANENT_ADDRESS_PROOF && this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER) {
      const addressDesc = this.getAddressProofDesc();
      const addressValidation = this.validateDocumentNumber(addressDesc, this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER);
      if (!addressValidation.isValid) {
        this.message.error(addressValidation.message, '');
        isOk = false;
      }
    }

    if (this.personalInfo.RELIGION == 'G') {
      for (let field of this.mendetory_religion) {
        if (!this.personalInfo[field.field as keyof PersonalInfo]) {
          this.message.error(`${field.message} is Mandatory`, '');
          isOk = false;
        }
      }
    }

    if (this.personalInfo.CASTE == 'G') {
      for (let field of this.mendentory_cast) {
        if (!this.personalInfo[field.field as keyof PersonalInfo]) {
          this.message.error(`${field.message} is Mandatory`, '');
          isOk = false;
        }
      }
    }

    // if (this.personalInfo.IS_MINOR) {
    //   for (let field of this.mendentory_minor) {
    //     if (!this.personalInfo[field.field as keyof PersonalInfo]) {
    //       this.message.error(`${field.message} is Mandatory`, '');
    //       isOk = false;
    //     }
    //   }
    // }

    if (this.personalInfo.IS_DISABLED) {
      const disVal = this.personalInfo.TYPE_OF_DISABILITY;
      if (disVal === null || disVal === undefined || (typeof disVal === 'string' && !disVal.trim()) || disVal === '') {
        this.message.error("Type of Disability is Mandatory", '');
        isOk = false;
      }

      const pct = this.personalInfo.DISABILITY_PERCENTAGE;
      if (pct !== null && pct !== undefined && (pct as any) !== '') {
        const percentage = Number(pct);
        if (percentage > 100 || percentage < 0) {
          this.message.error("Disability Percentage must be between 0 and 100", '');
          isOk = false;
        }
      }

      const udid = this.personalInfo.UDID_NO;
      if (!udid || udid.trim().length !== 18) {
        this.message.error("UDID Number must be exactly 18 characters", '');
        isOk = false;
      }
    }

    if (isOk) {
      if (this.personalInfo.ID) {
        // this.convertToString();
        this.api.updateAplicant(this.personalInfo).subscribe({
          next: (res) => {
            if (res.code == 200) {
              this.message.success("Personal Information updated successfully!", '');
              // this.convertToNumber();
              this.getApplicantPersonal();
              personal.next(res);
            }
            else {
              this.message.error('Failed to update personal info', '');
              personal.next(res);
            }
          },
          error: (err) => {
            this.message.error("Internal Server Error!", err);
            personal.error('err')
          },
          complete: () => {
            console.info("Add Personal Info Request Completed!");
            personal.complete();
          }
        })
      }
      else {

      }
    }
    else {
      personal.error("All mendetory fields are not filled");
    }

    return personal;
  }

  showOtpField: boolean = false;

  getOtp() {
    if (!this.personalInfo.EMAIL_ID) {
      this.message.error("Please enter Email ID.", "");
      return;
    }
    if (/[A-Z]/.test(this.personalInfo.EMAIL_ID)) {
      this.message.error("Email ID cannot contain uppercase letters. Please use lowercase letters only.", "");
      return;
    }
    const emailRegex = /^[a-z0-9]+@[a-z0-9.-]+\.(com|in|co\.in|org|net|co)$/;
    if (!emailRegex.test(this.personalInfo.EMAIL_ID)) {
      this.message.error("Please enter a valid email address (lowercase letters and numbers only, ending with .com, .in, .co.in, .org, .net, or .co).", "");
      return;
    }

    this.api.getEmailOtp(this.personalInfo.EMAIL_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.message.success("OTP has been sent.", 'Please check your inbox');
          this.showOtpField = true;
        }
        else {
          this.message.error("Something Went Wrong!", "");
        }
      },
      error: (err) => {
        console.log(err);
      }
    })
  }

  verifyEmail() {
    this.api.verifyEmail(this.OTP, this.personalInfo.EMAIL_ID).subscribe({
      next: (res) => {
        if (res['code'] == 200) {
          this.message.success("Email Verified Successfully!", "");
          this.showOtpField = false;
          this.personalInfo.IS_EMAIL_VERIFIED = true;
          this.OTP = '';
        }
        else {
          this.message.error("Something Went Wrong!", "");
        }
      },
      error: (err) => {
        console.log(err);
      }
    })
  }

  PROFESSION_LIST = [
    { value: 'A', lable: 'Employee' },
    { value: 'B', lable: 'Self Employeed' },
    { value: 'C', lable: 'Business' },
    { value: 'D', lable: 'Retired' },
    { value: 'E', lable: 'Student' },
    { value: 'F', lable: 'House Wife' },
    { value: 'G', lable: 'Other' },
    { value: ' ', lable: 'None' }
  ];


  NATURE_OF_SERVICE_LIST = [
    { value: 'A', lable: 'Central/State Government' },
    { value: 'B', lable: 'Private Company' },
    { value: ' ', lable: 'None' }
  ];

  SELF_EMPLOYED_LIST = [
    { value: 'A', lable: 'CA' },
    { value: 'B', lable: 'Doctor' },
    { value: 'C', lable: 'Advisor' },
    { value: 'D', lable: 'Trader' },
    { value: 'E', lable: 'Engineer' },
    { value: 'F', lable: 'Advocate' },
    { value: 'G', lable: 'Software' },
    { value: 'H', lable: 'Other' },
    { value: ' ', lable: 'None' }

  ];

  NATURE_OF_BUSINESS_LIST = [
    { value: 'A', lable: 'Agriculture' },
    { value: 'B', lable: 'Trader' },
    { value: 'C', lable: 'Manufacture' },
    { value: 'D', lable: 'Retailer' },
    { value: 'E', lable: 'Wholesaler' },
    { value: 'F', lable: 'Businessman' },
    { value: ' ', lable: 'None' }
  ];

  SOURCE_OF_FUNDS_LIST = [
    { value: 'A', lable: 'Business income' },
    { value: 'B', lable: 'Commission Income' },
    { value: 'C', lable: 'Salary Income' },
    { value: 'D', lable: 'Rent Income' },
    { value: 'E', lable: 'Agri Income' },
    { value: 'F', lable: 'Pension Income' },
    { value: 'G', lable: 'Family Income' },
    { value: ' ', lable: 'None' }
  ];

  showFund: boolean = true;
  showBusiness: boolean = false;
  showService: boolean = false;
  showSelfEmployed: boolean = false;

  changeProfession() {
    if (this.personalInfo.PROFESSION == 'A') {
      this.showService = true;
      this.showBusiness = false;
      this.showSelfEmployed = false;
      this.personalInfo.SELF_EMPLOYED = ' ';
      this.personalInfo.NATURE_OF_BUSINESS = ' '
    }
    else if (this.personalInfo.PROFESSION == 'B') {
      this.showService = false;
      this.showBusiness = false;
      this.showSelfEmployed = true;
      this.personalInfo.NATURE_OF_SERVICE = ' ';
      this.personalInfo.NATURE_OF_BUSINESS = ' '
    }
    else if (this.personalInfo.PROFESSION == 'C') {
      this.showService = false;
      this.showBusiness = true;
      this.showSelfEmployed = false;
      this.personalInfo.NATURE_OF_SERVICE = ' ';
      this.personalInfo.SELF_EMPLOYED = ' '
    }
    else {
      this.showService = false;
      this.showBusiness = false;
      this.showSelfEmployed = false;
      this.personalInfo.NATURE_OF_SERVICE = ' ';
      this.personalInfo.SELF_EMPLOYED = ' '
      this.personalInfo.NATURE_OF_BUSINESS = ' '
    }
  }

  id_mask: string = ''
  copyDocumentNoInIDProof() {
    this.personalInfo.ID_PROOF_NUMBER = '';

    if (this.checkForAadhaarID()) {
      this.personalInfo.ID_PROOF_NUMBER = this.personalInfo.AADHAAR_NUMBER;
    } else if (this.getIdProofDesc().includes('PAN') && this.personalInfo.PAN_NO) {
      this.personalInfo.ID_PROOF_NUMBER = this.personalInfo.PAN_NO;
    }
  }

  address_mask: string = ''
  copyDocumentNoInAddressProof() {

    this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER = ''


    if (this.checkForAadharAddress()) {
      this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER = this.personalInfo.AADHAAR_NUMBER;
    }

  }

  checkForAadhaarID() {
    this.id_mask = ''
    let id = this.personalInfo.ID_PROOF;

    let id_proof_arr = this.MASTERS[2].data.filter((value: any) => id == value.IDTPROOFID);

    if (id_proof_arr.length == 0) {
      return false;
    }

    let value = id_proof_arr[0].IDTPROOFDESC;

    let lower_value = value.toLowerCase();

    if ((lower_value.search("aadhaar") != -1 || lower_value.search("adhar") != -1 || lower_value.search("uid") != -1) && this.personalInfo.AADHAAR_NUMBER) {
      this.id_mask = 'XXXX XXXX 0000'
      return true

    }

    return false;

  }

  checkForAadharAddress() {
    let id = this.personalInfo.PERMANENT_ADDRESS_PROOF;
    this.address_mask = ''

    let address_proof_arr = this.MASTERS[1].data.filter((value: any) => id == value.ADDPROOFID);

    if (address_proof_arr.length == 0) {
      return false;
    }

    let value = address_proof_arr[0].ADDPROOFDESC;

    let lower_value = value.toLowerCase();

    if ((lower_value.search("aadhaar") != -1 || lower_value.search("aadhar") != -1 || lower_value.search("uid") != -1) && this.personalInfo.AADHAAR_NUMBER) {
      this.address_mask = 'XXXX XXXX 0000'
      return true;
    }

    return false;
  }

  getIdProofDesc(): string {
    if (!this.personalInfo.ID_PROOF || !this.MASTERS[2]?.data) return '';
    const item = this.MASTERS[2].data.find((v: any) => String(v.IDTPROOFID) === String(this.personalInfo.ID_PROOF));
    return item ? item.IDTPROOFDESC.toUpperCase() : '';
  }

  getAddressProofDesc(): string {
    if (!this.personalInfo.PERMANENT_ADDRESS_PROOF || !this.MASTERS[1]?.data) return '';
    const item = this.MASTERS[1].data.find((v: any) => String(v.ADDPROOFID) === String(this.personalInfo.PERMANENT_ADDRESS_PROOF));
    return item ? item.ADDPROOFDESC.toUpperCase() : '';
  }

  getIdProofPlaceholder(): string {
    const desc = this.getIdProofDesc();
    if (desc.includes('PAN')) return 'Enter PAN (e.g. ABCDE1234F)';
    if (desc.includes('AADHAAR') || desc.includes('AADHAR') || desc.includes('UID')) return 'Enter Aadhaar (12 digits)';
    if (desc.includes('VOTER')) return 'Enter Voter ID (e.g. ABC1234567)';
    if (desc.includes('PASSPORT')) return 'Enter Passport (e.g. A1234567)';
    if (desc.includes('DRIVING') || desc.includes('LICENSE')) return 'Enter DL (e.g. MH1420110062821)';
    return 'Enter ID Proof Number';
  }

  getAddressProofPlaceholder(): string {
    const desc = this.getAddressProofDesc();
    if (desc.includes('AADHAAR') || desc.includes('AADHAR') || desc.includes('UID')) return 'Enter Aadhaar (12 digits)';
    if (desc.includes('VOTER')) return 'Enter Voter ID (e.g. ABC1234567)';
    if (desc.includes('PASSPORT')) return 'Enter Passport (e.g. A1234567)';
    if (desc.includes('DRIVING') || desc.includes('LICENSE')) return 'Enter DL (e.g. MH1420110062821)';
    if (desc.includes('RATION')) return 'Enter Ration Card Number';
    if (desc.includes('ELECTRICITY')) return 'Enter Electricity Consumer Number';
    if (desc.includes('BANK') || desc.includes('PASSBOOK') || desc.includes('STATEMENT')) return 'Enter Bank Account Number';
    return 'Enter Address Proof Number';
  }

  getIdProofMaxLength(): number {
    const desc = this.getIdProofDesc();
    if (desc.includes('PAN')) return 10;
    if (desc.includes('PASSPORT')) return 8;
    if (desc.includes('VOTER')) return 16;
    if (desc.includes('AADHAAR') || desc.includes('AADHAR') || desc.includes('UID')) return 14;
    if (desc.includes('DRIVING') || desc.includes('LICENSE')) return 16;
    return 30;
  }

  getAddressProofMaxLength(): number {
    const desc = this.getAddressProofDesc();
    if (desc.includes('PASSPORT')) return 8;
    if (desc.includes('VOTER')) return 16;
    if (desc.includes('AADHAAR') || desc.includes('AADHAR') || desc.includes('UID')) return 14;
    if (desc.includes('DRIVING') || desc.includes('LICENSE')) return 16;
    return 30;
  }

  onIdProofNumberChange(val: string): void {
    const desc = this.getIdProofDesc();
    if (
      desc.includes('PAN') ||
      desc.includes('VOTER') ||
      desc.includes('PASSPORT') ||
      desc.includes('DRIVING') ||
      desc.includes('LICENSE')
    ) {
      this.personalInfo.ID_PROOF_NUMBER = (val || '').toUpperCase();
    } else {
      this.personalInfo.ID_PROOF_NUMBER = val;
    }
  }

  onAddressProofNumberChange(val: string): void {
    const desc = this.getAddressProofDesc();
    if (
      desc.includes('PAN') ||
      desc.includes('VOTER') ||
      desc.includes('PASSPORT') ||
      desc.includes('DRIVING') ||
      desc.includes('LICENSE')
    ) {
      this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER = (val || '').toUpperCase();
    } else {
      this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER = val;
    }
  }

  validateDocumentNumber(docDesc: string, docNumber: string): { isValid: boolean; message: string } {
    if (!docNumber || !docNumber.trim()) {
      return { isValid: false, message: 'Document number is required' };
    }
    const cleanVal = docNumber.trim().toUpperCase().replace(/\s+/g, '');
    const desc = (docDesc || '').toUpperCase();

    // 1. PAN CARD: 5 letters + 4 digits + 1 letter (10 chars)
    if (desc.includes('PAN')) {
      const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
      if (!panRegex.test(cleanVal)) {
        return {
          isValid: false,
          message: 'Invalid PAN Card format. Must be 10 characters (e.g. ABCDE1234F): 5 letters, 4 digits, 1 letter.'
        };
      }
      return { isValid: true, message: '' };
    }

    // 2. AADHAAR / UID: 12 digits
    if (desc.includes('AADHAAR') || desc.includes('AADHAR') || desc.includes('UID')) {
      const aadhaarDigits = docNumber.replace(/[^0-9]/g, '');
      if (aadhaarDigits.length !== 12) {
        return {
          isValid: false,
          message: 'Invalid Aadhaar Card number. Must be exactly 12 digits.'
        };
      }
      return { isValid: true, message: '' };
    }

    // 3. VOTER ID: Standard EPIC 3 letters + 7 digits or 10-16 alphanumeric
    if (desc.includes('VOTER')) {
      const voterRegex = /^[A-Z]{3}[0-9]{7}$/;
      const flexibleVoterRegex = /^[A-Z0-9\/-]{10,16}$/;
      if (!voterRegex.test(cleanVal) && !flexibleVoterRegex.test(cleanVal)) {
        return {
          isValid: false,
          message: 'Invalid Voter ID format. Standard EPIC format is 3 letters followed by 7 digits (e.g. ABC1234567).'
        };
      }
      return { isValid: true, message: '' };
    }

    // 4. PASSPORT: 1 letter + 7 digits
    if (desc.includes('PASSPORT')) {
      const passportRegex = /^[A-Z]{1}[0-9]{7}$/;
      if (!passportRegex.test(cleanVal)) {
        return {
          isValid: false,
          message: 'Invalid Passport format. Must be 1 letter followed by 7 digits (e.g. A1234567).'
        };
      }
      return { isValid: true, message: '' };
    }

    // 5. DRIVING LICENSE: Standard 15-16 alphanumeric characters
    if (desc.includes('DRIVING') || desc.includes('LICENSE') || desc.includes('LICENCE')) {
      const dlClean = cleanVal.replace(/[-\s]/g, '');
      const dlRegex = /^[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7}$/;
      const generalDlRegex = /^[A-Z]{2}[0-9A-Z]{11,14}$/;
      if (!dlRegex.test(dlClean) && !generalDlRegex.test(dlClean)) {
        return {
          isValid: false,
          message: 'Invalid Driving License format. Standard format is 15-16 alphanumeric characters (e.g. MH1420110062821).'
        };
      }
      return { isValid: true, message: '' };
    }

    // 6. RATION CARD: 8 to 20 characters
    if (desc.includes('RATION')) {
      if (cleanVal.length < 8 || cleanVal.length > 20) {
        return {
          isValid: false,
          message: 'Invalid Ration Card number. Must be between 8 and 20 characters.'
        };
      }
      return { isValid: true, message: '' };
    }

    // 7. ELECTRICITY / TELEPHONE BILL: 5 to 25 characters
    if (desc.includes('ELECTRICITY') || desc.includes('TELEPHONE') || desc.includes('BILL')) {
      const billClean = docNumber.replace(/[^0-9A-Za-z]/g, '');
      if (billClean.length < 5 || billClean.length > 25) {
        return {
          isValid: false,
          message: 'Consumer/Account number must be between 5 and 25 characters.'
        };
      }
      return { isValid: true, message: '' };
    }

    // 8. BANK PASSBOOK / STATEMENT: 9 to 18 digits
    if (desc.includes('PASSBOOK') || desc.includes('STATEMENT') || desc.includes('BANK')) {
      const accClean = docNumber.replace(/[^0-9]/g, '');
      if (accClean.length < 9 || accClean.length > 18) {
        return {
          isValid: false,
          message: 'Bank Account number must be between 9 and 18 digits.'
        };
      }
      return { isValid: true, message: '' };
    }

    // Fallback for OTHER documents: min 2 characters
    if (cleanVal.length < 2) {
      return {
        isValid: false,
        message: 'Document number must be at least 2 characters.'
      };
    }

    return { isValid: true, message: '' };
  }

  isIdProofNumberInvalid(): boolean {
    if (!this.personalInfo.ID_PROOF || !this.personalInfo.ID_PROOF_NUMBER) {
      return false;
    }
    const desc = this.getIdProofDesc();
    const res = this.validateDocumentNumber(desc, this.personalInfo.ID_PROOF_NUMBER);
    return !res.isValid;
  }

  getIdProofErrorTip(): string {
    if (!this.personalInfo.ID_PROOF || !this.personalInfo.ID_PROOF_NUMBER) {
      return '';
    }
    const desc = this.getIdProofDesc();
    const res = this.validateDocumentNumber(desc, this.personalInfo.ID_PROOF_NUMBER);
    return res.message;
  }

  isAddressProofNumberInvalid(): boolean {
    if (!this.personalInfo.PERMANENT_ADDRESS_PROOF || !this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER) {
      return false;
    }
    const desc = this.getAddressProofDesc();
    const res = this.validateDocumentNumber(desc, this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER);
    return !res.isValid;
  }

  getAddressProofErrorTip(): string {
    if (!this.personalInfo.PERMANENT_ADDRESS_PROOF || !this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER) {
      return '';
    }
    const desc = this.getAddressProofDesc();
    const res = this.validateDocumentNumber(desc, this.personalInfo.PERMANENT_ADDRESS_PROOF_NUMBER);
    return res.message;
  }

  isEmailInvalid(): boolean {
    if (!this.personalInfo.EMAIL_ID) {
      return false;
    }
    if (/[A-Z]/.test(this.personalInfo.EMAIL_ID)) {
      return true;
    }
    const emailRegex = /^[a-z0-9]+@[a-z0-9.-]+\.(com|in|co\.in|org|net|co)$/;
    return !emailRegex.test(this.personalInfo.EMAIL_ID);
  }

  getEmailErrorTip(): string {
    if (!this.personalInfo.EMAIL_ID) {
      return '';
    }
    if (/[A-Z]/.test(this.personalInfo.EMAIL_ID)) {
      return 'Uppercase letters are not allowed. Please enter email in lowercase.';
    }
    const emailRegex = /^[a-z0-9]+@[a-z0-9.-]+\.(com|in|co\.in|org|net|co)$/;
    if (!emailRegex.test(this.personalInfo.EMAIL_ID)) {
      return 'Email ID is invalid (e.g. example123@gmail.com).';
    }
    return '';
  }

  aadhaarVerify: Aadhaar = new Aadhaar(this.api, this.message);

  getAadhaarData() {
    const rawAadhaar = this.personalInfo?.AADHAAR_NUMBER !== undefined && this.personalInfo?.AADHAAR_NUMBER !== null
      ? String(this.personalInfo.AADHAAR_NUMBER).trim()
      : '';
    if (!rawAadhaar || !/^\d{12}$/.test(rawAadhaar)) {
      return;
    }
    this.api.getAadhaarData(this.personalInfo.APPLICANT_NO, rawAadhaar).subscribe({
      next: (res) => {
        if (res['code'] == 200 && res['data'].length > 0) {

          this.aadhaarVerify.aadhar_history = res['data'][0];
          if (this.aadhaarVerify.aadhar_history.ADDRESS_ID.length > 0) {
            this.aadhaarVerify.aadhar_address = this.aadhaarVerify.aadhar_history.ADDRESS_ID[0];
          }
          // this.hideAadhar = true;
          this.aadhaarVerify.MakeHistory();

        }
      }
    })
  }

  getDisabilityOptionValue(option: any): string {
    if (!option || typeof option !== 'object') return '';
    const raw = option.CODE ?? option.IMP_CODE ?? option.ID ?? option.NAME ?? '';
    return raw !== undefined && raw !== null ? String(raw).trim() : '';
  }

  compareDisabilityValue = (o1: any, o2: any): boolean => {
    if (o1 === null || o1 === undefined || o2 === null || o2 === undefined) {
      return o1 === o2;
    }
    const s1 = String(o1).trim();
    const s2 = String(o2).trim();
    if (s1.toLowerCase() === s2.toLowerCase()) return true;
    if (/^\d+$/.test(s1) && /^\d+$/.test(s2)) {
      return Number(s1) === Number(s2);
    }
    return false;
  };

  syncDisabilitySelection(): void {
    if (!this.personalInfo) return;
    const raw = this.personalInfo.TYPE_OF_DISABILITY as any;
    if (raw === null || raw === undefined || raw === '') return;

    const strVal = String(raw).trim();
    if (!strVal) return;

    const options = this.MASTERS?.[14]?.data;
    if (Array.isArray(options) && options.length > 0) {
      const matched = options.find((opt: any) => {
        const optVal = this.getDisabilityOptionValue(opt);
        const optId = opt?.ID !== undefined && opt?.ID !== null ? String(opt.ID).trim() : '';
        const optImpCode = opt?.IMP_CODE !== undefined && opt?.IMP_CODE !== null ? String(opt.IMP_CODE).trim() : '';
        const optLabel = String(opt?.TYPEOFIMPAIRMENT || opt?.NAME || opt?.DESCRIPTION || '').trim();
        return (
          this.compareDisabilityValue(optVal, strVal) ||
          this.compareDisabilityValue(optId, strVal) ||
          this.compareDisabilityValue(optImpCode, strVal) ||
          (optLabel && optLabel.toLowerCase() === strVal.toLowerCase())
        );
      });
      if (matched) {
        this.personalInfo.TYPE_OF_DISABILITY = this.getDisabilityOptionValue(matched);
        return;
      }
    }

    this.personalInfo.TYPE_OF_DISABILITY = strVal;
  }

  onDisabilityStatusChange(enabled: boolean) {
    if (!enabled) {
      this.personalInfo.TYPE_OF_DISABILITY = '';
      this.personalInfo.DISABILITY_PERCENTAGE = null;
      this.personalInfo.UDID_NO = '';
    }
  }

}

interface ADDRESS_STATE {
  STATE: string;
}


interface ADDRESS_DISTRICT {
  DISTRICT: string;
}

interface ADDRESS_TALUKA {
  TALUKA: string;
}

interface ADDRESS_VILLAGE {
  VILLAGE: string;
}
