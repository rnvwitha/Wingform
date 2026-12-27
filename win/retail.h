// Only fixed catalogue entries can be fetched. Network threads never access COM.
#include "stores.h"
constexpr UINT_PTR refreshTimer=27;
struct Job {
    HANDLE thread;
    ICoreWebView2Deferral* defer;
    ICoreWebView2WebResourceRequestedEventArgs* event;
    BYTE* body; DWORD size;
};
Job jobs[ARRAYSIZE(shops)]={};
struct Net {
    HINTERNET h;
    ~Net(){if(h)WinHttpCloseHandle(h);}
};
DWORD WINAPI fetchShop(void* param){
    Job& job=*static_cast<Job*>(param);
    const auto& shop=shops[&job-jobs];
    Net session{WinHttpOpen(L"Wingform/1.5 (RC price lookup)",WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,nullptr,nullptr,0)};
    if(!session.h)return 1;
    WinHttpSetTimeouts(session.h,6000,7000,9500,9500);
    Net host{WinHttpConnect(session.h,shop.host,INTERNET_DEFAULT_HTTPS_PORT,0)};
    if(!host.h)return 1;
    Net request{WinHttpOpenRequest(host.h,L"GET",shop.path,nullptr,nullptr,nullptr,WINHTTP_FLAG_SECURE|WINHTTP_FLAG_REFRESH)};
    if(!request.h)return 1;
    DWORD deny=WINHTTP_DISABLE_REDIRECTS|WINHTTP_DISABLE_COOKIES|WINHTTP_DISABLE_AUTHENTICATION;
    if(!WinHttpSetOption(request.h,WINHTTP_OPTION_DISABLE_FEATURE,&deny,sizeof deny))return 1;
    DWORD decompress=WINHTTP_DECOMPRESSION_FLAG_GZIP|WINHTTP_DECOMPRESSION_FLAG_DEFLATE;
    WinHttpSetOption(request.h,WINHTTP_OPTION_DECOMPRESSION,&decompress,sizeof decompress);
    if(!WinHttpSendRequest(request.h,L"Cache-Control: no-cache\r\n",(DWORD)-1,nullptr,0,0,0)||
       !WinHttpReceiveResponse(request.h,nullptr))return 1;
    DWORD status=0,len=sizeof(status);
    if(!WinHttpQueryHeaders(request.h,WINHTTP_QUERY_STATUS_CODE|WINHTTP_QUERY_FLAG_NUMBER,nullptr,&status,&len,nullptr)||status!=200)return 1;
    const DWORD cap=3000000;
    job.body=static_cast<BYTE*>(HeapAlloc(GetProcessHeap(),0,cap));
    if(!job.body)return 1;
    DWORD n=0,got=0;
    auto deadline=GetTickCount64()+14000;
    while(n<cap && GetTickCount64()<deadline){
        if(!WinHttpReadData(request.h,job.body+n,(cap-n)>16384?16384:(cap-n),&got))return 1;
        if(!got){job.size=n;return 0;}
        n+=got;
    }
    return 1;
}
void deliver(Job& j){
    IStream* stream=j.size?SHCreateMemStream(j.body,j.size):nullptr;
    ICoreWebView2WebResourceResponse* response=nullptr;
    if(engine&&SUCCEEDED(engine->CreateWebResourceResponse(stream,stream?200:503,stream?L"OK":L"Unavailable",
        L"Content-Type: text/plain; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff",&response))&&response){
        j.event->put_Response(response);response->Release();
    }
    if(stream)stream->Release();
    j.defer->Complete();j.defer->Release();j.event->Release();
    if(j.body)HeapFree(GetProcessHeap(),0,j.body);
    if(j.thread)CloseHandle(j.thread);
    j={};
}
void checkPrices(){
    bool pending=false;
    for(auto& j:jobs)if(j.thread){
        if(WaitForSingleObject(j.thread,0)==WAIT_OBJECT_0)deliver(j);else pending=true;
    }
    if(!pending)KillTimer(frame,refreshTimer);
}
bool startPrice(PCWSTR url, ICoreWebView2WebResourceRequestedEventArgs* e){
    for(unsigned i=0;i<ARRAYSIZE(shops);++i){
        wchar_t expected[72];
        StringCchPrintfW(expected,ARRAYSIZE(expected),L"%lsprice/%u",home,i);
        if(wcscmp(expected,url)!=0)continue;
        auto& j=jobs[i];
        if(j.event||!SetTimer(frame,refreshTimer,80,nullptr))return false;
        if(FAILED(e->GetDeferral(&j.defer))||!j.defer)return false;
        j.event=e;e->AddRef();
        j.thread=CreateThread(nullptr,0,fetchShop,&j,0,nullptr);
        if(!j.thread)deliver(j);
        return true;
    }
    return false;
}
