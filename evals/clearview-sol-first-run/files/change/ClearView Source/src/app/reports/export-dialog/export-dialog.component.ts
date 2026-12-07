import { Component } from '@angular/core';

interface Recipient { id: number; name: string; }

@Component({
  selector: 'cv-export-dialog',
  templateUrl: './export-dialog.component.html',
  styleUrls: ['./export-dialog.component.scss'],
})
export class ExportDialogComponent {
  fileName = '';
  formats = [{ id: 'csv', name: 'CSV' }, { id: 'xlsx', name: 'Excel' }];
  format: { id: string; name: string } | null = null;
  exporting = false;
  progressText = '';
  recipients: Recipient[] = [{ id: 1, name: 'Ana' }, { id: 2, name: 'Raj' }];

  getLocalizationString(key: string, def: string): string { return def; }

  remove(r: Recipient): void {
    this.recipients = this.recipients.filter(x => x.id !== r.id);
  }
}
