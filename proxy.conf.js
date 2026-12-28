module.exports = {
    "/digilocker-fetch": {
        target: "https://s3.amazonaws.com",
        secure: true,
        changeOrigin: true,
        router(req) {
            const parsedReq = new URL(req.url, "http://localhost");
            const targetUrl = parsedReq.searchParams.get("url");
            if (!targetUrl) {
                throw new Error("Missing url query parameter");
            }
            const parsedTarget = new URL(targetUrl);
            const host = parsedTarget.hostname.toLowerCase();
            if (
                parsedTarget.protocol !== "https:" ||
                !(
                    host.endsWith(".amazonaws.com") ||
                    host.endsWith(".cloudfront.net") ||
                    host.endsWith(".googleapis.com") ||
                    host.endsWith(".surepass.io") ||
                    host.endsWith(".surepass.app")
                )
            ) {
                throw new Error(`Disallowed host: ${host}`);
            }
            return parsedTarget.origin;
        },
        pathRewrite(pathStr) {
            const parsedReq = new URL(pathStr, "http://localhost");
            const targetUrl = parsedReq.searchParams.get("url");
            if (!targetUrl) return pathStr;
            const parsedTarget = new URL(targetUrl);
            return `${parsedTarget.pathname}${parsedTarget.search}`;
        },
        onProxyRes(proxyRes, req) {
            delete proxyRes.headers['access-control-allow-origin'];
            proxyRes.headers['access-control-allow-origin'] = req.headers.origin || '*';
        }
    }
};
