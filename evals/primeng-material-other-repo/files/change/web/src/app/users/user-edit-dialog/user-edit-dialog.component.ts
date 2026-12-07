import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { ToastModule } from 'primeng/toast';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { NgIf } from '@angular/common';
import { TranslatePipe } from '../../shared/translate.pipe';

@Component({
  selector: 'ua-user-edit-dialog',
  standalone: true,
  imports: [DialogModule, ButtonModule, TooltipModule, ToastModule, MatFormFieldModule, MatInputModule, MatIconModule, MatButtonModule, ReactiveFormsModule, NgIf, TranslatePipe],
  templateUrl: './user-edit-dialog.component.html',
})
export class UserEditDialogComponent {
  visible = true;
  saved = false;
  form = new FormGroup({ email: new FormControl('', [Validators.required, Validators.email]) });
  deleteUser(): void { this.visible = false; }
}
