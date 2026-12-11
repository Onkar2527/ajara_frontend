import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { NzStatus } from 'ng-zorro-antd/core/types';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { ApiService } from 'src/app/service/api.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent implements OnInit, OnDestroy {

  @Output() forgotPasswordEvent: EventEmitter<boolean> = new EventEmitter<boolean>();

  step: 'request' | 'verify' | 'reset' = 'request';
  identifier = '';
  username = '';
  maskedEmail = '';
  otp = '';
  resetToken = '';
  newPassword = '';
  confirmPassword = '';

  newPasswordStatus: NzStatus = '';
  repeatPasswordStatus: NzStatus = '';

  newPasswordVisible = false;
  repeatPasswordVisible = false;

  isSpinning = false;
  resendCountdown = 0;
  private resendTimer: any = null;

  passwordPatternStr = '';
  passwordPatternRegex!: RegExp;
  passwordPolicyData: any;
  validationString = '';

  passwordPolicyStrObj = {
    capital_letter: '',
    small_letter: '',
    number: '',
    symbol: '',
    passLength: ''
  };

  constructor(private api: ApiService, private message: NzNotificationService) { }

  ngOnInit(): void {
    this.checkFeatureFlag();
    this.getPasswordPolicy();
  }

  ngOnDestroy(): void {
    this.clearResendTimer();
  }

  checkFeatureFlag(): void {
    if (!environment.enableForgotPassword) {
      this.forgotPasswordEvent.emit(false);
      return;
    }

    this.api.getForgotPasswordStatus().subscribe({
      next: (res) => {
        if (!(res && res['code'] == 200 && res['ENABLE_FORGOT_PASSWORD'])) {
          this.message.warning('Forgot Password is disabled', '');
          this.forgotPasswordEvent.emit(false);
        }
      },
      error: () => {
        this.forgotPasswordEvent.emit(false);
      }
    });
  }

  getPasswordPolicy(): void {
    this.isSpinning = true;
    this.api.getPasswordPolicyData().subscribe({
      next: (res) => {
        this.isSpinning = false;
        if (res['code'] == 200 && res['data']) {
          this.passwordPolicyData = res['data'];
          this.passwordPatternStr = `^(?=(.*[A-Z]){${this.passwordPolicyData.FR_CAPITAL_LETTERS},})(?=(.*[a-z]){${this.passwordPolicyData.FR_SMALL_LETTERS},})(?=(.*\\d){${this.passwordPolicyData.FR_NUMBERS},})(?=(.*[\\W_]){${this.passwordPolicyData.FR_SYMBOLS},}).{${this.passwordPolicyData.PASSWORD_LENGTH},}$`;
          this.passwordPatternRegex = new RegExp(String.raw`${this.passwordPatternStr}`);

          this.passwordPolicyStrObj.capital_letter = `${this.passwordPolicyData.FR_CAPITAL_LETTERS ? `${this.passwordPolicyData.FR_CAPITAL_LETTERS} capital (uppercase) letter${this.passwordPolicyData.FR_CAPITAL_LETTERS != 1 ? 's' : ''}` : ''}`;
          this.passwordPolicyStrObj.small_letter = `${this.passwordPolicyData.FR_SMALL_LETTERS ? `${this.passwordPolicyData.FR_SMALL_LETTERS} lowercase letter${this.passwordPolicyData.FR_SMALL_LETTERS != 1 ? 's' : ''}` : ''}`;
          this.passwordPolicyStrObj.number = `${this.passwordPolicyData.FR_NUMBERS ? `${this.passwordPolicyData.FR_NUMBERS} number${this.passwordPolicyData.FR_NUMBERS != 1 ? 's' : ''}` : ''}`;
          this.passwordPolicyStrObj.symbol = `${this.passwordPolicyData.FR_SYMBOLS ? `${this.passwordPolicyData.FR_SYMBOLS} symbol${this.passwordPolicyData.FR_SYMBOLS != 1 ? 's' : ''}` : ''}`;
          this.passwordPolicyStrObj.passLength = `${this.passwordPolicyData.PASSWORD_LENGTH ? `Minimum ${this.passwordPolicyData.PASSWORD_LENGTH} character${this.passwordPolicyData.PASSWORD_LENGTH != 1 ? 's' : ''}` : ''}`;

          this.validationString = `Password must contain the following : ${this.passwordPolicyStrObj.small_letter}
          ${this.passwordPolicyStrObj.capital_letter}
          ${this.passwordPolicyStrObj.number}
          ${this.passwordPolicyStrObj.symbol}
          ${this.passwordPolicyStrObj.passLength}`
            .split('\n')
            .map(s => s.trim())
            .filter(Boolean)
            .join(', ');
        }
      },
      error: () => {
        this.isSpinning = false;
      }
    });
  }

  newPasswordChange(): void {
    if (!this.passwordPatternRegex || this.passwordPatternRegex.test(this.newPassword)) {
      this.newPasswordStatus = '';
    } else {
      this.newPasswordStatus = 'error';
    }
    if (this.confirmPassword) {
      this.repeatPasswordChange();
    }
  }

  repeatPasswordChange(): void {
    if (this.newPassword == this.confirmPassword) {
      this.repeatPasswordStatus = '';
    } else {
      this.repeatPasswordStatus = 'error';
    }
  }

  sendOtp(): void {
    const id = (this.identifier || '').trim();
    if (!id) {
      this.message.error('Please Provide Username or Registered Email', '');
      return;
    }

    this.isSpinning = true;
    this.api.forgotPasswordSendOtp(id).subscribe({
      next: (res) => {
        this.isSpinning = false;
        if (res['code'] == 200 && res['data']) {
          this.username = res['data']['USER_NAME'] || id;
          this.maskedEmail = res['data']['MASKED_EMAIL'] || '';
          this.otp = '';
          this.step = 'verify';
          this.startResendTimer(30);
          this.message.success('OTP Sent', `A 6-digit OTP has been sent to ${this.maskedEmail}`);
        } else {
          if (res['retryAfterSeconds']) {
            this.startResendTimer(Number(res['retryAfterSeconds']));
          }
          this.message.error(res['message'] || 'Failed to send OTP', '');
        }
      },
      error: (err) => {
        this.isSpinning = false;
        this.message.error(err?.error?.message || 'Failed to send OTP', '');
      }
    });
  }

  verifyOtp(): void {
    const code = (this.otp || '').trim();
    if (!code || code.length < 6) {
      this.message.error('Please Enter the 6-digit OTP', '');
      return;
    }

    this.isSpinning = true;
    this.api.forgotPasswordVerifyOtp(this.username || this.identifier.trim(), code).subscribe({
      next: (res) => {
        this.isSpinning = false;
        if (res['code'] == 200 && res['data']?.['RESET_TOKEN']) {
          this.resetToken = res['data']['RESET_TOKEN'];
          this.username = res['data']['USER_NAME'] || this.username;
          this.step = 'reset';
          this.clearResendTimer();
          this.message.success('OTP Verified', 'Please set your new password');
        } else {
          this.message.error(res['message'] || 'Invalid OTP', '');
        }
      },
      error: (err) => {
        this.isSpinning = false;
        this.message.error(err?.error?.message || 'Failed to verify OTP', '');
      }
    });
  }

  save(): void {
    if (!this.newPassword) {
      this.message.error('Please Enter New Password', '');
      return;
    }

    if (this.passwordPatternRegex && !this.passwordPatternRegex.test(this.newPassword)) {
      this.message.error('Please Enter Password According to Pattern', this.validationString);
      return;
    }

    if (this.newPassword != this.confirmPassword) {
      this.message.error("New Password and Repeat Password Don't Match", '');
      return;
    }

    this.isSpinning = true;
    this.api.forgotPasswordReset(this.username, this.resetToken, this.newPassword).subscribe({
      next: (res) => {
        this.isSpinning = false;
        if (res['code'] == 200) {
          this.message.success('Password Reset Successfully', 'Please log in with your new password');
          this.forgotPasswordEvent.emit(true);
        } else {
          this.message.error(res['message'] || 'Failed to update password', '');
        }
      },
      error: (err) => {
        this.isSpinning = false;
        this.message.error(err?.error?.message || 'Failed to update password', '');
      }
    });
  }

  goToLogin(): void {
    this.clearResendTimer();
    this.forgotPasswordEvent.emit(false);
  }

  private startResendTimer(seconds: number): void {
    this.clearResendTimer();
    this.resendCountdown = seconds;
    this.resendTimer = setInterval(() => {
      if (this.resendCountdown > 0) {
        this.resendCountdown--;
      } else {
        this.clearResendTimer();
      }
    }, 1000);
  }

  private clearResendTimer(): void {
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
      this.resendTimer = null;
    }
    this.resendCountdown = 0;
  }

}
