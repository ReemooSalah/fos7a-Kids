const isMobile = process.env.NEXT_PUBLIC_MOBILE_BUILD === '1'

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // تطبيق الجوال: ملفات ثابتة تُحزم داخل التطبيق (npm run build:mobile)
  ...(isMobile
    ? { output: 'export', images: { unoptimized: true } }
    : {
        // الروابط القديمة للمحتوى
        redirects: async () => [{ source: '/content/:id', destination: '/content?id=:id', permanent: false }],
      }),
}

module.exports = nextConfig
