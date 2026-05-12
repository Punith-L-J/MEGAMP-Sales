import pandas as pd
import numpy as np

def clean_num(x):
    if pd.isna(x) or x == "-" or str(x).strip() == "":
        return 0.0
    try:
        val = str(x).replace(',', '').replace(' ', '').strip()
        if not val: return 0.0
        return float(val)
    except:
        return 0.0

df_raw = pd.read_excel('Book1.xlsx', sheet_name='Sheet2', header=None)

kam_summaries = {}
target_kams = ['Ravindra - North KA', 'Rudregowda - South KA', 'Uvaraj - TN', 'Thanga TN', 'Mani TN']

for i in range(len(df_raw)):
    val0 = str(df_raw.iloc[i, 0]).strip()
    if any(tk in val0 for tk in target_kams):
        kam_name = next(tk for tk in target_kams if tk in val0)
        if kam_name not in kam_summaries:
            kam_summaries[kam_name] = {
                'collected': clean_num(df_raw.iloc[i, 1]),
                'target_val': clean_num(df_raw.iloc[i, 2]),
                'customers': []
            }
    if len(kam_summaries) == 5:
        break

current_kam = None
for i in range(7, len(df_raw)):
    row = df_raw.iloc[i]
    val0 = str(row[0]).strip() if pd.notna(row[0]) else ""
    
    found_kam = None
    for k in kam_summaries.keys():
        if k == val0:
            found_kam = k
            break
    
    if found_kam:
        current_kam = found_kam
        continue
        
    if not val0 or val0 in ["KAM", "Total", "nan"] or "Sales" in val0 or str(row[1]).strip() == "Total Collected":
        continue
        
    if current_kam:
        kam_summaries[current_kam]['customers'].append({
            'name': val0,
            'collected': clean_num(row[1]),
            'target_val': clean_num(row[2])
        })

for kam, info in kam_summaries.items():
    c_coll = sum(c['collected'] for c in info['customers'])
    e_coll = info['collected']
    c_targ = sum(c['target_val'] for c in info['customers'])
    e_targ = info['target_val']
    print(f"{kam}:")
    print(f"  Target: Excel={e_targ}, Sum={c_targ}, Diff={e_targ - c_targ}")
    print(f"  Collect: Excel={e_coll}, Sum={c_coll}, Diff={e_coll - c_coll}")

