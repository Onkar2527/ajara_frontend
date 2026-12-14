import { Component, OnInit } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { ApiService } from 'src/app/service/api.service';

interface AddressMasterForm {
  STATEID: string;
  DISTRICTID: string;
  DISTRICTDESC: string;
  TALUKAID: string;
  TALUKADESC: string;
  CITYID: string;
  CITYDESC: string;
  AREAID: string;
  AREADESC: string;
}

interface AddressInsertStatus {
  isDistrictInserted?: boolean;
  isTalukaInserted?: boolean;
  isCityInserted?: boolean;
  isAreaInserted?: boolean;
}

@Component({
  selector: 'app-address-master',
  templateUrl: './address-master.component.html',
  styleUrls: ['./address-master.component.css']
})
export class AddressMasterComponent implements OnInit {
  formData: AddressMasterForm = this.createEmptyForm();

  statesList: any[] = [];
  selectedStateCode: string | null = null;
  statesLoading = false;

  isModalVisible = false;
  isSubmitting = false;
  isSucceed = false;
  isFailed = false;
  errorMessage = '';
  insertStatus: AddressInsertStatus | null = null;

  constructor(
    private api: ApiService,
    private notification: NzNotificationService
  ) { }

  ngOnInit(): void {
    this.loadStates();
  }

  private createEmptyForm(): AddressMasterForm {
    return {
      STATEID: '',
      DISTRICTID: '',
      DISTRICTDESC: '',
      TALUKAID: '',
      TALUKADESC: '',
      CITYID: '',
      CITYDESC: '',
      AREAID: '',
      AREADESC: ''
    };
  }

  loadStates(): void {
    this.statesLoading = true;
    this.api.getMasters(13).subscribe({
      next: (res) => {
        if (res?.code === 200 && Array.isArray(res.data)) {
          this.statesList = res.data;
        }
        this.statesLoading = false;
      },
      error: () => {
        this.statesLoading = false;
      }
    });
  }

  onStateSelect(stateId: string | null): void {
    if (stateId !== null && stateId !== undefined) {
      this.formData.STATEID = String(stateId);
    }
  }

  onSubmit(): void {
    const requiredLabels: Array<{ key: keyof AddressMasterForm; label: string }> = [
      { key: 'STATEID', label: 'State Code' },
      { key: 'DISTRICTID', label: 'District Code' },
      { key: 'DISTRICTDESC', label: 'District Name' },
      { key: 'TALUKAID', label: 'Taluka Code' },
      { key: 'TALUKADESC', label: 'Taluka Name' },
      { key: 'CITYID', label: 'City Code' },
      { key: 'CITYDESC', label: 'City Name' },
      { key: 'AREAID', label: 'Area Code' },
      { key: 'AREADESC', label: 'Area Name' }
    ];

    for (const field of requiredLabels) {
      if (!String(this.formData[field.key] ?? '').trim()) {
        this.notification.error('Validation Error', `${field.label} is mandatory`);
        return;
      }
    }

    this.isModalVisible = true;
    this.isSubmitting = true;
    this.isSucceed = false;
    this.isFailed = false;
    this.errorMessage = '';
    this.insertStatus = null;

    this.api.createAddressMaster(this.formData).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        if (res?.code === 200) {
          this.isSucceed = true;
          this.isFailed = false;
          this.insertStatus = res.data || null;
          this.notification.success('Success', 'Address Master saved successfully.');
        } else {
          this.isFailed = true;
          this.isSucceed = false;
          this.errorMessage = res?.error || res?.message || 'Failed to save address information.';
          this.notification.error('Failed', this.errorMessage);
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.isFailed = true;
        this.isSucceed = false;
        this.errorMessage = err?.error?.error || err?.error?.message || 'Failed to save address information.';
        this.notification.error('Error', this.errorMessage);
      }
    });
  }

  closeModal(): void {
    const wasSuccess = this.isSucceed;
    this.isModalVisible = false;
    this.isSubmitting = false;
    this.isSucceed = false;
    this.isFailed = false;
    this.errorMessage = '';
    this.insertStatus = null;
    if (wasSuccess) {
      this.resetForm();
    }
  }

  resetForm(): void {
    this.formData = this.createEmptyForm();
    this.selectedStateCode = null;
  }
}
