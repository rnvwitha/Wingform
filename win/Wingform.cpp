#define WIN32_LEAN_AND_MEAN
#undef _WIN32_WINNT
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <winhttp.h>
#include <objbase.h>
#include <shlobj.h>
#include <shellapi.h>
#include <shlwapi.h>
#include <strsafe.h>
#include <WebView2.h>

namespace {
constexpr auto title=L"Wingform \u2014 RC Aircraft Analyzer";
constexpr auto home=L"https://wingform.invalid/";
constexpr UINT startupFailure=WM_APP+1;
constexpr int iconId=101, pageId=201, loaderId=202;
HWND frame=nullptr;
HINSTANCE module=nullptr;
ICoreWebView2Controller* controller=nullptr;
ICoreWebView2Environment* engine=nullptr;
ICoreWebView2* browser=nullptr;
wchar_t appdir[MAX_PATH+64]={};
bool closing=false;

struct Asset {
    const BYTE* bytes;
    DWORD size;
    bool get(int n) {
        HRSRC resource=FindResourceW(module,MAKEINTRESOURCEW(n),RT_RCDATA);
        if(!resource) return false;
        HGLOBAL data=LoadResource(module,resource);
        if(!data) return false;
        bytes=static_cast<const BYTE*>(LockResource(data));
        size=SizeofResource(module,resource);
        return bytes && size;
    }
};
Asset page{};

bool makeFolder(const wchar_t* path) {
    if(CreateDirectoryW(path,nullptr))return true;
    DWORD attr=GetFileAttributesW(path);
    return attr!=INVALID_FILE_ATTRIBUTES && (attr&FILE_ATTRIBUTE_DIRECTORY) && !(attr&FILE_ATTRIBUTE_REPARSE_POINT);
}
bool dataDir(){
    if(FAILED(SHGetFolderPathW(nullptr,CSIDL_LOCAL_APPDATA|CSIDL_FLAG_CREATE,nullptr,SHGFP_TYPE_CURRENT,appdir)))return false;
    if(FAILED(StringCchCatW(appdir,ARRAYSIZE(appdir),L"\\Wingform"))) return false;
    return makeFolder(appdir);
}
// Only open the exact file shipped with the application. Keep a read lock
// across the call to LoadLibraryEx so the verified loader cannot be changed.
HANDLE installResource(PCWSTR path, const Asset& asset) {
    HANDLE saved=CreateFileW(path,GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr);
    if(saved!=INVALID_HANDLE_VALUE){
        DWORD done=0;
        bool wrote=WriteFile(saved,asset.bytes,asset.size,&done,nullptr)&&done==asset.size;
        CloseHandle(saved);
        if(!wrote){DeleteFileW(path);return INVALID_HANDLE_VALUE;}
    }
    HANDLE h=CreateFileW(path,GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,FILE_FLAG_OPEN_REPARSE_POINT,nullptr);
    if(h==INVALID_HANDLE_VALUE)return h;
    BY_HANDLE_FILE_INFORMATION fi{};
    bool ok=GetFileInformationByHandle(h,&fi) && !(fi.dwFileAttributes&FILE_ATTRIBUTE_REPARSE_POINT) &&
             fi.nFileSizeHigh==0 && fi.nFileSizeLow==asset.size;
    BYTE block[4096];
    for(DWORD offset=0;ok && offset<asset.size;){
        DWORD count=asset.size-offset;if(count>sizeof(block))count=sizeof(block);
        DWORD got=0;
        ok=ReadFile(h,block,count,&got,nullptr) && got==count && !memcmp(block,asset.bytes+offset,count);
        offset+=count;
    }
    if(!ok){CloseHandle(h);return INVALID_HANDLE_VALUE;}
    return h;
}
HMODULE loadWebView(){
    Asset dll{};
    if(!dll.get(loaderId))return nullptr;
    wchar_t path[512];
    if(FAILED(StringCchPrintfW(path,ARRAYSIZE(path),L"%ls\\WebView2-1.0.2903.40-x64",appdir)) || !makeFolder(path))return nullptr;
    if(FAILED(StringCchCatW(path,ARRAYSIZE(path),L"\\WebView2Loader.dll")))return nullptr;
    HANDLE file=installResource(path,dll);
    if(file==INVALID_HANDLE_VALUE)return nullptr;
    HMODULE result=LoadLibraryExW(path,nullptr,LOAD_LIBRARY_SEARCH_SYSTEM32|LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR);
    CloseHandle(file);
    return result;
}
void alternative(){
    if(closing)return;
    closing=true;
    if(MessageBoxW(frame,L"Wingform could not start Microsoft Edge WebView2. Open the offline calculator in your default browser instead?\n\nThe browser will use separate local storage for saved designs.",L"Wingform",MB_ICONINFORMATION|MB_YESNO)==IDYES){
        wchar_t path[512];
        StringCchPrintfW(path,ARRAYSIZE(path),L"%ls\\Wingform-1.5.html",appdir);
        HANDLE h=installResource(path,page);
        bool ok=(h!=INVALID_HANDLE_VALUE);
        if(ok) {
            ok=reinterpret_cast<INT_PTR>(ShellExecuteW(frame,L"open",path,nullptr,nullptr,SW_SHOWNORMAL))>32;
            CloseHandle(h);
        }
        if(!ok)MessageBoxW(frame,L"Unable to open Wingform. Check that you have a default browser or install Microsoft Edge WebView2 Runtime.",L"Wingform",MB_OK|MB_ICONERROR);
    }
    DestroyWindow(frame);
}
void fail(){if(!closing)PostMessageW(frame,startupFailure,0,0);}
void updateSize(){
    if(!controller||closing)return;
    RECT rc;
    GetClientRect(frame,&rc);
    if(rc.right>0&&rc.bottom>0)controller->put_Bounds(rc);
}
// Process-lifetime COM event sinks. Each has one permanently held owner reference.
template<class T> class Listener : public T {
    LONG count=1;
    GUID type;
  public:
    explicit Listener(GUID id):type(id){}
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID id,void** out) override {
        if(!out)return E_POINTER;
        *out=nullptr;
        const GUID unknown={0,0,0,{0xc0,0,0,0,0,0,0,0x46}};
        if(!IsEqualGUID(type,id)&&!IsEqualGUID(id,unknown))return E_NOINTERFACE;
        *out=static_cast<T*>(this);AddRef();return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef()override{return InterlockedIncrement(&count);}
    ULONG STDMETHODCALLTYPE Release()override{return InterlockedDecrement(&count);}
};
#include "retail.h"
class Content final: public Listener<ICoreWebView2WebResourceRequestedEventHandler>{
public:
    Content():Listener({0xab00b74c,0x15f1,0x4646,{0x80,0xe8,0xe7,0x63,0x41,0xd2,0x5d,0x71}}){}
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2WebResourceRequestedEventArgs* event) override {
        if(!engine||closing)return S_OK;
        ICoreWebView2WebResourceRequest* req=nullptr;
        LPWSTR uri=nullptr;
        if(SUCCEEDED(event->get_Request(&req))&&req){req->get_Uri(&uri);req->Release();}
        bool found=uri&&wcscmp(uri,home)==0;
        if(uri&&!found&&startPrice(uri,event)){CoTaskMemFree(uri);return S_OK;}
        CoTaskMemFree(uri);
        IStream* stream=found?SHCreateMemStream(page.bytes,page.size):nullptr;
        if(found&&!stream){fail();return E_OUTOFMEMORY;}
        ICoreWebView2WebResourceResponse* response=nullptr;
        HRESULT r=engine->CreateWebResourceResponse(stream,found?200:404,found?L"OK":L"Not Found",
             L"Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff",&response);
        if(stream)stream->Release();
        if(SUCCEEDED(r)&&response){r=event->put_Response(response);response->Release();}
        if(FAILED(r))fail();
        return r;
    }
} content;
class Navigation final: public Listener<ICoreWebView2NavigationStartingEventHandler>{
public:
    Navigation():Listener({0x9adbe429,0xf36d,0x432b,{0x9d,0xdc,0xf8,0x88,0x1f,0xbd,0x76,0xe3}}){}
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2NavigationStartingEventArgs* event) override {
        LPWSTR uri=nullptr;event->get_Uri(&uri);
        if(!uri||wcscmp(uri,home)!=0)event->put_Cancel(TRUE);
        CoTaskMemFree(uri);
        return S_OK;
    }
} navigation;
class LoadResult final: public Listener<ICoreWebView2NavigationCompletedEventHandler>{
public:
    LoadResult():Listener({0xd33a35bf,0x1c49,0x4f98,{0x93,0xab,0x00,0x6e,0x05,0x33,0xfe,0x1c}}){}
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2NavigationCompletedEventArgs* event) override {
        BOOL success=FALSE;
        if(SUCCEEDED(event->get_IsSuccess(&success))&&!success){
            COREWEBVIEW2_WEB_ERROR_STATUS error{};
            if(SUCCEEDED(event->get_WebErrorStatus(&error))&&error!=COREWEBVIEW2_WEB_ERROR_STATUS_OPERATION_CANCELED)fail();
        }
        return S_OK;
    }
} loadResult;
class Reference final: public Listener<ICoreWebView2NewWindowRequestedEventHandler>{
public:
    Reference():Listener({0xd4c185fe,0xc81c,0x4989,{0x97,0xaf,0x2d,0x3f,0xa7,0xab,0x56,0x51}}){}
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2NewWindowRequestedEventArgs* event) override {
        event->put_Handled(TRUE);
        LPWSTR uri=nullptr;BOOL user=FALSE;
        event->get_IsUserInitiated(&user);event->get_Uri(&uri);
        const wchar_t* allowed[]={L"https://en.rcsunnysky.com/",L"https://aeromodellingtutor.in/",L"https://stemvolt.in/",L"https://rees52.com/",L"https://www1.grc.nasa.gov/",L"https://mar-c.org/",L"https://indianrobostore.com/",L"https://www.flyrobo.in/",L"https://robokits.co.in/",L"https://robu.in/",L"https://fioparts.com/",L"https://www.hobbywing.com/",L"https://tanishrc.in/",L"https://www.vortex-rc.com/",L"https://www.uavmarketplace.in/",L"https://www.flitetest.com/",L"https://www.theampeer.org/"};
        if(user&&uri)for(auto prefix:allowed)if(wcsncmp(uri,prefix,wcslen(prefix))==0){
            ShellExecuteW(frame,L"open",uri,nullptr,nullptr,SW_SHOWNORMAL);
            break;
        }
        CoTaskMemFree(uri);
        return S_OK;
    }
} reference;
class StartWindow final:public Listener<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>{
public:
    StartWindow():Listener({0x6c4819f3,0xc9b7,0x4260,{0x81,0x27,0xc9,0xf5,0xbd,0xe7,0xf6,0x8c}}){}
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT code,ICoreWebView2Controller* view) override {
        if(closing)return S_OK;
        if(FAILED(code)||!view){fail();return S_OK;}
        controller=view;controller->AddRef();
        if(FAILED(controller->get_CoreWebView2(&browser))||!browser){fail();return S_OK;}
        ICoreWebView2Settings* settings=nullptr;
        if(SUCCEEDED(browser->get_Settings(&settings))&&settings){
            settings->put_IsStatusBarEnabled(FALSE);settings->put_IsScriptEnabled(TRUE);
            settings->put_IsWebMessageEnabled(FALSE);settings->put_AreHostObjectsAllowed(FALSE);
            settings->Release();
        }
        EventRegistrationToken token{};
        updateSize();
        controller->put_IsVisible(TRUE);
        if(FAILED(browser->AddWebResourceRequestedFilter(L"https://wingform.invalid/*",COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL))||
           FAILED(browser->add_WebResourceRequested(&content,&token))||
           FAILED(browser->add_NavigationStarting(&navigation,&token))||
           FAILED(browser->add_NavigationCompleted(&loadResult,&token))||
           FAILED(browser->add_NewWindowRequested(&reference,&token))||
           FAILED(browser->Navigate(home)))fail();
        controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
        return S_OK;
    }
} startWindow;
class StartEngine final:public Listener<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>{
public:
    StartEngine():Listener({0x4e8a3389,0xc9d8,0x4bd2,{0xb6,0xb5,0x12,0x4f,0xee,0x6c,0xc1,0x4d}}){}
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT code,ICoreWebView2Environment* env) override {
        if(closing)return S_OK;
        if(FAILED(code)||!env){fail();return S_OK;}
        engine=env;engine->AddRef();
        if(FAILED(env->CreateCoreWebView2Controller(frame,&startWindow)))fail();
        return S_OK;
    }
} startEngine;
LRESULT CALLBACK handle(HWND window,UINT message,WPARAM w,LPARAM l){
    switch(message){
    case WM_TIMER:if(w==refreshTimer&&!closing)checkPrices();return 0;
    case WM_GETMINMAXINFO:
        reinterpret_cast<MINMAXINFO*>(l)->ptMinTrackSize=POINT{380,450};return 0;
    case WM_SIZE:
        if(controller&&!closing){controller->put_IsVisible(w!=SIZE_MINIMIZED);updateSize();}
        return 0;
    case WM_MOVE:
        if(controller&&!closing)controller->NotifyParentWindowPositionChanged();
        break;
    case WM_DPICHANGED:{
        RECT* rc=reinterpret_cast<RECT*>(l);
        SetWindowPos(window,nullptr,rc->left,rc->top,rc->right-rc->left,rc->bottom-rc->top,SWP_NOZORDER|SWP_NOACTIVATE);return 0;
    }
    case WM_SETFOCUS:
        if(controller&&!closing)controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
        return 0;
    case startupFailure:alternative();return 0;
    case WM_DESTROY:
        closing=true;
        if(controller)controller->Close();
        if(browser){browser->Release();browser=nullptr;}
        if(controller){controller->Release();controller=nullptr;}
        if(engine){engine->Release();engine=nullptr;}
        PostQuitMessage(0);return 0;
    }
    return DefWindowProcW(window,message,w,l);
}
}
int WINAPI WinMain(HINSTANCE instance,HINSTANCE,LPSTR,int show){
    module=instance;
    SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_SYSTEM32|LOAD_LIBRARY_SEARCH_USER_DIRS);
    if(FAILED(CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED)))return 1;
    if(!page.get(pageId)||!dataDir()){
        MessageBoxW(nullptr,L"Wingform could not access the app data folder or calculator.",title,MB_ICONERROR|MB_OK);CoUninitialize();return 2;
    }
    WNDCLASSEXW cls{};
    cls.cbSize=sizeof(cls);cls.hInstance=instance;cls.lpfnWndProc=handle;
    cls.lpszClassName=L"Wingform.RCAnalyzer";cls.hCursor=LoadCursorW(nullptr,IDC_ARROW);
    cls.hIcon=LoadIconW(instance,MAKEINTRESOURCEW(iconId));
    cls.hbrBackground=reinterpret_cast<HBRUSH>(COLOR_WINDOW+1);
    if(!RegisterClassExW(&cls)){CoUninitialize();return 3;}
    RECT area{};SystemParametersInfoW(SPI_GETWORKAREA,0,&area,0);
    int width=area.right-area.left, height=area.bottom-area.top;
    if(width>1500)width=1500;
    if(height>1000)height=1000;
    frame=CreateWindowExW(0,cls.lpszClassName,title,WS_OVERLAPPEDWINDOW|WS_CLIPCHILDREN,
        (area.right+area.left-width)/2,(area.bottom+area.top-height)/2,width,height,nullptr,nullptr,instance,nullptr);
    if(!frame){CoUninitialize();return 4;}
    ShowWindow(frame,(show==SW_SHOWNORMAL&&height<980)?SW_SHOWMAXIMIZED:show);
    UpdateWindow(frame);
    auto loader=loadWebView();
    auto start=loader?reinterpret_cast<decltype(&CreateCoreWebView2EnvironmentWithOptions)>(
        GetProcAddress(loader,"CreateCoreWebView2EnvironmentWithOptions")):nullptr;
    wchar_t profile[512];StringCchPrintfW(profile,ARRAYSIZE(profile),L"%ls\\Profile",appdir);
    if(!start||FAILED(start(nullptr,profile,nullptr,&startEngine)))fail();
    MSG msg{};
    while(GetMessageW(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
    CoUninitialize();
    return 0;
}
