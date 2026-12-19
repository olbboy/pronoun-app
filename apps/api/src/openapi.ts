export const OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'Vần Vui API',
    version: '1.0.0',
    description:
      'REST API tách biệt trên Cloudflare Workers + D1 SQLite (100% Free Tier) cho ứng dụng học đánh vần Tiếng Việt trẻ 3–6 tuổi.',
  },
  paths: {
    '/api/v1/health': {
      get: { summary: 'Health & Free-Tier status check', responses: { '200': { description: 'OK' } } },
    },
    '/api/v1/phonics/spell': {
      get: {
        summary: 'Phân tách và đánh vần chuẩn SGK Tiếng Việt 1 cho bất kỳ tiếng nào',
        parameters: [{ name: 'word', in: 'query', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Syllable spelling breakdown' } },
      },
    },
    '/api/v1/phonics/blend': {
      post: {
        summary: 'Ghép âm đầu + vần + thanh điệu với bộ kiểm tra chính tả tự động',
        responses: { '200': { description: 'BlendResult' } },
      },
    },
    '/api/v1/households': {
      post: { summary: 'Tạo mã gia đình ẩn danh và hồ sơ bé đầu tiên', responses: { '201': { description: 'Created' } } },
    },
    '/api/v1/households/{syncCode}': {
      get: { summary: 'Đồng bộ hồ sơ bé, cài đặt phụ huynh và từ gia đình qua Mã gia đình', responses: { '200': { description: 'Household bundle' } } },
    },
    '/api/v1/profiles/{profileId}/sync': {
      post: { summary: 'Đồng bộ theo lô bất biến (Idempotent batch sync) tiết kiệm hạn mức D1 Free', responses: { '200': { description: 'Sync summary' } } },
    },
    '/api/v1/profiles/{profileId}/dashboard': {
      get: { summary: 'Tổng hợp KPI, chuỗi 7 ngày, bản đồ nhiệt làm chủ và nhật ký học gần đây', responses: { '200': { description: 'DashboardResponse' } } },
    },
    '/api/v1/households/{syncCode}/custom-words': {
      get: { summary: 'Danh sách từ gia đình', responses: { '200': { description: 'Custom words' } } },
      post: { summary: 'Thêm từ gia đình (tự động đánh vần chuẩn SGK)', responses: { '201': { description: 'Created' } } },
    },
    '/api/v1/households/{syncCode}/settings': {
      get: { summary: 'Đọc cài đặt phụ huynh', responses: { '200': { description: 'ParentSettings' } } },
      patch: { summary: 'Cập nhật giới hạn thời lượng màn hình, tốc độ giọng đọc', responses: { '200': { description: 'Updated' } } },
    },
  },
} as const;
