import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'حدث خطأ غير متوقع في التطبيق.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error?.toLowerCase().includes('quota exceeded')) {
        message = 'تم استهلاك الحد اليومي المجاني لقاعدة البيانات، سيتم التصفير غداً.';
      } else if (parsed.error?.toLowerCase().includes('permission')) {
        message = 'لا تملك صلاحية كافية لتنفيذ هذا الإجراء.';
      }
    } catch {
      if (error.message.toLowerCase().includes('quota exceeded')) {
        message = 'تم استهلاك الحد اليومي المجاني لقاعدة البيانات، سيتم التصفير غداً.';
      }
    }
    return { hasError: true, errorMessage: message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b0614] text-[#f4efff] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#130b24] border border-[#2e1e52] rounded-2xl p-8 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#f4efff]">تعذر إكمال العرض</h1>
            <p className="text-sm text-[#b8a7dc] leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#9333ea] hover:bg-[#a855f7] text-white text-sm font-medium transition-colors"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
