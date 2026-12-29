const KNOWN_NAMES = new Set(
  `
    cp437 cp737 cp770 cp771 cp772 cp773 cp774 cp775 cp813 cp819 cp850 cp851 cp852 cp855 cp856 cp857
    cp858 cp860 cp861 cp862 cp863 cp865 cp866 cp868 cp869 cp874 cp901 cp902 cp904 cp912 cp915 cp916
    cp920 cp921 cp922 cp1004 cp1008 cp1046 cp1089 cp1124 cp1125 cp1129 cp1133 cp1161 cp1162 cp1163
    cp1167 cp1250 cp1251 cp1252 cp1253 cp1254 cp1255 cp1256 cp1257 cp1258 cp1282 cp4909 cp5347
    cp9066 cp9448 cp10007
    ibm437 ibm775 ibm813 ibm819 ibm848 ibm850 ibm851 ibm852 ibm855 ibm856 ibm857 ibm858 ibm860
    ibm861 ibm862 ibm863 ibm865 ibm866 ibm868 ibm869 ibm874 ibm901 ibm902 ibm904 ibm912 ibm915
    ibm916 ibm920 ibm921 ibm922 ibm1004 ibm1008 ibm1046 ibm1089 ibm1124 ibm1129 ibm1133 ibm1161
    ibm1162 ibm1163 ibm1167 ibm4909 ibm5347 ibm9066 ibm9448
    windows-874 windows-1250 windows-1251 windows-1252 windows-1253 windows-1254 windows-1255
    windows-1256 windows-1257 windows-1258
    iso-8859-1 iso-8859-2 iso-8859-3 iso-8859-4 iso-8859-5 iso-8859-6 iso-8859-7 iso-8859-8
    iso-8859-9 iso-8859-10 iso-8859-11 iso-8859-13 iso-8859-14 iso-8859-15 iso-8859-16
    iso8859-1 iso8859-2 iso8859-3 iso8859-4 iso8859-5 iso8859-6 iso8859-7 iso8859-8 iso8859-9
    iso8859-10 iso8859-11 iso8859-13 iso8859-14 iso8859-15 iso8859-16
    latin1 latin2 latin3 latin4 latin5 latin6 latin7 latin8 latin9 latin10 latin-9
    koi8-r koi8-ru koi8-t koi8-u
    armscii-8 hp-roman8 mac-cyrillic macintosh tcvn5712-1 tis-620 viscii
  `
    .trim()
    .split(/\s+/),
);

export function codePageNameWarning(name: string): string | null {
  return KNOWN_NAMES.has(name) ? null : `Tlačič may not know the code page ${name}.`;
}
